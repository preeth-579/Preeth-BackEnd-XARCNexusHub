import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

/**
 * WebSocket gateway for real-time communication between the backend and Agent.exe clients.
 *
 * Protocol:
 *  - Agent connects with query param: ?machineId=<id>&apiKey=<key>
 *  - Backend emits  "command:dispatch"  to the machine's room when a command is issued
 *  - Agent  emits   "command:status"    to report EXECUTING / COMPLETED / FAILED
 *  - Backend emits  "command:updated"   to all connected admin browsers when status changes
 */
@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:5173', '*'],
    credentials: true,
  },
  namespace: '/agent',
})
export class CommandsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(CommandsGateway.name);

  /** machineId → socket.id mapping (one agent per machine) */
  private readonly machineClients = new Map<string, string>();

  handleConnection(client: Socket) {
    const machineId = client.handshake.query.machineId as string;
    const apiKey = client.handshake.query.apiKey as string;
    const expectedKey = process.env.AGENT_API_KEY;

    if (!machineId) {
      this.logger.warn(`Connection rejected — no machineId: ${client.id}`);
      client.disconnect();
      return;
    }

    // Validate API key for agent connections (browsers skip this by using machineId='browser')
    if (machineId !== 'browser' && apiKey !== expectedKey) {
      this.logger.warn(`Connection rejected — bad apiKey for machine ${machineId}`);
      client.disconnect();
      return;
    }

    // Force disconnect any previous connection for this machineId to avoid duplicate deliveries
    const oldSocketId = this.machineClients.get(machineId);
    if (oldSocketId && oldSocketId !== client.id) {
      const oldSocket = this.server.of('/agent').sockets.get(oldSocketId);
      if (oldSocket) {
        this.logger.log(`Disconnecting duplicate connection for machine ${machineId} (old socket=${oldSocketId})`);
        oldSocket.disconnect();
      }
    }


    // Join a named room so we can target commands to this machine
    client.join(`machine:${machineId}`);
    this.machineClients.set(machineId, client.id);
    this.logger.log(`Agent connected: machine=${machineId} socket=${client.id}`);
  }


  handleDisconnect(client: Socket) {
    for (const [machineId, socketId] of this.machineClients.entries()) {
      if (socketId === client.id) {
        this.machineClients.delete(machineId);
        this.logger.log(`Agent disconnected: machine=${machineId}`);
        break;
      }
    }
  }

  /** Push a new command to the room associated with a machineId */
  sendCommandToMachine(machineId: string, command: any) {
    this.server.to(`machine:${machineId}`).emit('command:dispatch', command);
    this.logger.log(`Dispatched command ${command.id} to machine:${machineId}`);
  }

  /** Broadcast status update to all browser admin clients */
  broadcastStatusUpdate(command: any) {
    this.server.to('machine:browser').emit('command:updated', command);
    this.logger.log(`Status update broadcast: command=${command.id} status=${command.status}`);
  }

  /** Agent reports its status back (also handled via REST, but this covers real-time) */
  @SubscribeMessage('command:ack')
  handleCommandAck(@MessageBody() data: any, @ConnectedSocket() client: Socket) {
    this.logger.log(`ACK from ${client.id}: commandId=${data.commandId} status=${data.status}`);
    // Status is persisted via REST PATCH — just broadcast the ack to admins here
    this.server.to('machine:browser').emit('command:updated', data);
  }
}
