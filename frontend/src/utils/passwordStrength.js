
import { ZxcvbnFactory } from '@zxcvbn-ts/core';

let checkerPromise = null;

async function getPasswordChecker() {
  if (!checkerPromise) {
    checkerPromise = Promise.all([
      import('@zxcvbn-ts/language-common'),
      import('@zxcvbn-ts/language-en'),
    ])
      .then(([common, english]) => {
        return new ZxcvbnFactory({
          dictionary: {
            ...common.dictionary,
            ...english.dictionary,
          },
          graphs: common.adjacencyGraphs,
          translations: english.translations,
          useLevenshteinDistance: true,
        });
      })
      .catch((error) => {
        checkerPromise = null;
        throw error;
      });
  }

  return checkerPromise;
}

export async function evaluatePassword(password) {
  if (typeof password !== 'string') {
    throw new TypeError('Password must be a string.');
  }

  if (password.length === 0) {
    return null;
  }

  const checker = await getPasswordChecker();

  return checker.check(password);
}
