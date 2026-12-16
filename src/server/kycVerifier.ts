import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { KycVerificationResponse } from '../types/marketplace';
import {
  doesRoleRequireCarteGrise,
  evaluateKycDecision,
  KycAiRawResult,
  KycUploadInput,
  stripDataUrlPrefix,
} from '../utils/kyc';

const EPHEMERAL_SIGNING_KEY = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  return process.env.KYC_SIGNING_SECRET?.trim() || EPHEMERAL_SIGNING_KEY;
}

function createSignedKycReceipt(payload: {
  displayName: string;
  wilayaCode: string;
  method: string;
  score: number;
  verifiedAt: string;
}): string {
  const digest = crypto
    .createHmac('sha256', getSigningSecret())
    .update(
      `${payload.displayName}|${payload.wilayaCode}|${payload.method}|${payload.score}|${payload.verifiedAt}`
    )
    .digest('hex')
    .slice(0, 32);
  return `kyc_v1_${payload.method}_${digest}`;
}

let cachedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

const KYC_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    cni: {
      type: 'object',
      properties: {
        isAuthenticDocument: {
          type: 'boolean',
          description:
            'True only if the image clearly depicts an Algerian National Identity Card (بطاقة التعريف الوطنية / Carte Nationale d’Identité) or official Algerian biometric ID card.',
        },
        isReadable: {
          type: 'boolean',
          description: 'True if key printed text and card structure are legible without severe blur or cropping.',
        },
        confidence: {
          type: 'number',
          description: 'Confidence score from 0 to 100.',
        },
        holderNameDetected: {
          type: 'string',
          description: 'Detected full name on the card if readable, else empty string.',
        },
        documentNumberDetected: {
          type: 'string',
          description: 'Detected ID number or last 4 digits if readable, else empty string.',
        },
        wilayaCodeDetected: {
          type: 'string',
          description: '2-digit Algerian wilaya code (01-58) if visible, else empty string.',
        },
        reasonAr: {
          type: 'string',
          description: 'Concise Arabic explanation (1 sentence) of the National ID card check.',
        },
      },
      required: ['isAuthenticDocument', 'isReadable', 'confidence', 'reasonAr'],
    },
    carteGrise: {
      type: 'object',
      properties: {
        isAuthenticDocument: {
          type: 'boolean',
          description:
            'True only if the second image clearly depicts an Algerian Vehicle Registration Card (بطاقة ترقيم المركبة / Carte Grise).',
        },
        isReadable: {
          type: 'boolean',
          description: 'True if registration plate, vehicle category, or owner fields are readable.',
        },
        confidence: {
          type: 'number',
          description: 'Confidence score from 0 to 100.',
        },
        holderNameDetected: {
          type: 'string',
          description: 'Owner name printed on Carte Grise if readable, else empty string.',
        },
        documentNumberDetected: {
          type: 'string',
          description: 'Vehicle registration / plate number if readable, else empty string.',
        },
        wilayaCodeDetected: {
          type: 'string',
          description: '2-digit Algerian wilaya code (01-58) from the plate suffix if visible, else empty string.',
        },
        vehicleCategoryDetected: {
          type: 'string',
          description: 'Detected vehicle category (e.g. Camion / Fourgon / Tracteur Routier) if visible.',
        },
        reasonAr: {
          type: 'string',
          description: 'Concise Arabic explanation (1 sentence) of the Carte Grise check.',
        },
      },
      required: ['isAuthenticDocument', 'isReadable', 'confidence', 'reasonAr'],
    },
    nameConsistencyOk: {
      type: 'boolean',
      description:
        'True if the submitted user name is reasonably consistent with the document(s) (allowing Arabic/French transliteration differences) or if company name is used by a shipper.',
    },
    summaryAr: {
      type: 'string',
      description: 'Short, clear Arabic summary of the automatic verification result (1-2 sentences).',
    },
  },
  required: ['cni', 'nameConsistencyOk', 'summaryAr'],
};

export async function verifyAlgerianDocuments(
  input: KycUploadInput
): Promise<KycVerificationResponse> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('KYC_SERVICE_UNCONFIGURED');
  }

  const requiresCarteGrise = doesRoleRequireCarteGrise(input.role);
  const cniBase64 = stripDataUrlPrefix(input.cniImage!.base64Data);
  const cniMime = input.cniImage!.mimeType === 'image/jpg' ? 'image/jpeg' : input.cniImage!.mimeType;

  const contentBlocks: Array<
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'text'; text: string }
  > = [
    {
      type: 'image',
      mime_type: cniMime,
      data: cniBase64,
    },
  ];

  if (requiresCarteGrise && input.carteGriseImage) {
    const cgBase64 = stripDataUrlPrefix(input.carteGriseImage.base64Data);
    const cgMime =
      input.carteGriseImage.mimeType === 'image/jpg'
        ? 'image/jpeg'
        : input.carteGriseImage.mimeType;
    contentBlocks.push({
      type: 'image',
      mime_type: cgMime,
      data: cgBase64,
    });
  }

  const safeDisplayName = input.displayName.replace(/[\r\n"<>`]+/g, ' ').trim().slice(0, 60);
  const safeWilayaCode = input.wilayaCode.replace(/[^0-9]/g, '').slice(0, 2);
  const safePlatePrefix = (input.truckPlatePrefix || '')
    .replace(/[\r\n"<>`]+/g, ' ')
    .trim()
    .slice(0, 20);

  const instructionText = requiresCarteGrise
    ? `You are verifying onboarding documents for an Algerian freight carrier/driver on Transport Dz.
Image 1 MUST be an Algerian National Identity Card (بطاقة التعريف الوطنية - CNI).
Image 2 MUST be an Algerian Vehicle Registration Card (البطاقة الرمادية / Carte Grise / بطاقة ترقيم المركبة).
Submitted account details:
- Name: "${safeDisplayName}"
- Declared Wilaya Code: "${safeWilayaCode}"
- Declared Plate Prefix: "${safePlatePrefix}"

Inspect both images strictly:
1. Reject random photos, selfies, screenshots of blank screens, or unrelated objects with low confidence (<30) and isAuthenticDocument=false.
2. Accept genuine Algerian CNI (biometric or classic) and Algerian Carte Grise (yellow/grey vehicle card) with high confidence (80-98) if clearly readable.
3. Allow standard Arabic-to-French transliteration variance when checking nameConsistencyOk.
4. Provide concise, polite, professional Arabic feedback in reasonAr and summaryAr.`
    : `You are verifying onboarding identity for an Algerian freight shipper/merchant on Transport Dz.
Image 1 MUST be an Algerian National Identity Card (بطاقة التعريف الوطنية - CNI).
Submitted account details:
- Name: "${safeDisplayName}"
- Declared Wilaya Code: "${safeWilayaCode}"

Inspect Image 1 strictly:
1. Reject random photos, unrelated objects, or unreadable blur with low confidence (<30) and isAuthenticDocument=false.
2. Accept a genuine Algerian CNI (biometric or classic) with high confidence (80-98) if clearly readable.
3. Provide concise, polite, professional Arabic feedback in reasonAr and summaryAr.`;

  contentBlocks.push({ type: 'text', text: instructionText });

  const candidateModels = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'] as const;
  let interaction: Awaited<ReturnType<typeof ai.interactions.create>> | null = null;
  let lastError: unknown = null;

  for (const model of candidateModels) {
    try {
      interaction = await ai.interactions.create({
        model,
        system_instruction:
          'You are an automated Algerian KYC document verification engine for Transport Dz. Return ONLY valid JSON matching the requested schema. Be fair to genuine Algerian documents photographed by mobile phones, while firmly rejecting non-documents, blank images, or fake screenshots.',
        input: contentBlocks,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: KYC_RESPONSE_SCHEMA,
        },
        store: false,
      });
      break;
    } catch (err) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 0;
      if (status !== 503 && status !== 429) {
        throw err;
      }
    }
  }

  if (!interaction) {
    throw lastError instanceof Error ? lastError : new Error('KYC_SERVICE_UNAVAILABLE');
  }

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('KYC_EMPTY_RESPONSE');
  }

  let parsed: KycAiRawResult;
  try {
    parsed = JSON.parse(rawText) as KycAiRawResult;
  } catch {
    throw new Error('KYC_PARSE_ERROR');
  }

  const decision = evaluateKycDecision(parsed, requiresCarteGrise);
  const verifiedAt = new Date().toISOString();
  const receipt =
    decision.status === 'verified'
      ? createSignedKycReceipt({
          displayName: input.displayName.trim(),
          wilayaCode: input.wilayaCode,
          method: decision.verificationMethod,
          score: decision.score,
          verifiedAt,
        })
      : undefined;

  return {
    ...decision,
    receipt,
    verifiedAt,
  };
}
