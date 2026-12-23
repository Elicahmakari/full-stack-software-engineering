import {
  Injectable,
  BadGatewayException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface PaystackInitializeResponse {
  status: boolean;
  message: string;
  data?: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

@Injectable()
export class PaystackService {
  constructor(private readonly configService: ConfigService) {}

  async initializeTransaction(
    email: string,
    amountCents: number,
    reference: string,
  ) {
    const secretKey = this.configService.get<string>(
      'PAYSTACK_SECRET_KEY',
    );

    if (!secretKey) {
      throw new InternalServerErrorException(
        'Paystack secret key is not configured',
      );
    }

    if (
      !Number.isSafeInteger(amountCents) ||
      amountCents < 1
    ) {
      throw new InternalServerErrorException(
        'Invalid payment amount',
      );
    }

    let response: Response;

    try {
      response = await fetch(
        'https://api.paystack.co/transaction/initialize',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${secretKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            amount: amountCents,
            currency: 'KES',
            reference,
          }),
        },
      );
    } catch {
      throw new BadGatewayException(
        'Could not connect to Paystack',
      );
    }

    const result =
      (await response.json()) as PaystackInitializeResponse;

    if (
      !response.ok ||
      !result.status ||
      !result.data?.authorization_url
    ) {
      throw new BadGatewayException(
        result.message || 'Paystack payment initialization failed',
      );
    }

    return {
      authorizationUrl: result.data.authorization_url,
      accessCode: result.data.access_code,
      reference: result.data.reference,
    };
  }

  getSecretKey(): string {
    const secretKey = this.configService.get<string>(
      'PAYSTACK_SECRET_KEY',
    );

    if (!secretKey) {
      throw new InternalServerErrorException(
        'Paystack secret key is not configured',
      );
    }

    return secretKey;
  }
}