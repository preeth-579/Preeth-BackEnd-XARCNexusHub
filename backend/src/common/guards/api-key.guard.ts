import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';

/**
 * API Key guard — used to authenticate Agent.exe requests.
 * Checks the `x-api-key` header against the AGENT_API_KEY env variable.
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key'];
    const expectedKey = process.env.AGENT_API_KEY;

    if (!expectedKey) {
      throw new UnauthorizedException({ success: false, message: 'AGENT_API_KEY not configured on server' });
    }

    if (!apiKey || apiKey !== expectedKey) {
      throw new UnauthorizedException({ success: false, message: 'Invalid or missing API key' });
    }

    return true;
  }
}
