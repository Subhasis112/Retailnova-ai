type AiRequestOptions = {
  timeoutMs?: number;
};

const AI_SERVICE_URL = (process.env.AI_SERVICE_URL || 'http://localhost:8000').replace(/\/$/, '');

export class AiGatewayError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiGatewayError';
  }
}

async function requestAi<TResponse>(
  path: string,
  init: RequestInit = {},
  options: AiRequestOptions = {}
): Promise<TResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 3500);

  try {
    const response = await fetch(`${AI_SERVICE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init.headers || {}),
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new AiGatewayError(`AI gateway returned ${response.status} for ${path}`);
    }

    return (await response.json()) as TResponse;
  } catch (error) {
    if (error instanceof AiGatewayError) throw error;
    const message = error instanceof Error ? error.message : 'Unknown AI gateway error';
    throw new AiGatewayError(message);
  } finally {
    clearTimeout(timeout);
  }
}

export type VoiceAssistantResponse = {
  intent: string;
  response: string;
  confidence: number;
  language: string;
  routeHint?: {
    aisle: string;
    shelf: string;
  };
};

export type DemandForecastResponse = {
  category: string;
  current_stock: number;
  predicted_demand: number;
  confidence: number;
  recommendation: string;
};

export type ShelfDetectionResponse = {
  aisle: string;
  occupancy: number;
  status: string;
  detected_items: number;
  empty_slots: number;
  message: string;
};

export type CrowdAnalysisResponse = {
  zones: Array<{
    zone: string;
    density: number;
    prediction: number;
    trend: 'increasing' | 'stable' | 'decreasing';
  }>;
};

export const aiGateway = {
  health: () => requestAi<Record<string, unknown>>('/health', { method: 'GET' }),

  voiceAssistant: (payload: { text: string; language?: string }) =>
    requestAi<VoiceAssistantResponse>('/api/v1/voice-assistant', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  demandForecast: (payload: { category: string; current_stock: number }) =>
    requestAi<DemandForecastResponse>('/api/v1/demand-forecast', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  shelfDetection: (payload: { image_url?: string; aisle?: string; current_stock?: number; capacity?: number }) =>
    requestAi<ShelfDetectionResponse>('/api/v1/shelf-detection', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  crowdAnalysis: () => requestAi<CrowdAnalysisResponse>('/api/v1/crowd-analysis', { method: 'GET' }),
};
