
import type { LandingInterest } from './types';

/**
 * Textos ilustrativos de la landing.
 * No corresponden a conversaciones reales de usuarios.
 */
export const landingStories: Record<
  LandingInterest,
  {
    heroQuote: string;
    heroCaption: string;
    question: string;
    answer: string;
  }
> = {
  cine: {
    heroQuote: '“Lo mejor del cine es seguir hablando al salir.”',
    heroCaption: 'Una historia que empieza en el cine',
    question: '¿Qué película verías mil veces?',
    answer: 'La que siempre me deja algo que contar.',
  },

  cafe: {
    heroQuote: '“Un café sin prisa siempre merece otra historia.”',
    heroCaption: 'Un interés para conversar sin prisa',
    question: '¿Un café y una charla sin prisa?',
    answer: 'De esas que duran más que el café.',
  },

  conversaciones: {
    heroQuote: '“La ternura que aparece cuando nadie está mirando.”',
    heroCaption: 'Una historia por descubrir',
    question: '¿De qué podrías hablar durante horas?',
    answer: 'De las historias que aún no hemos contado.',
  },
};
