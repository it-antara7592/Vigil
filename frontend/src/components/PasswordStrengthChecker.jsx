
import { useEffect, useState } from 'react';
import { evaluatePassword } from '../utils/passwordStrength';

const strengthLevels = [
  { label: 'Very Weak', color: 'bg-red-600', text: 'text-red-600' },
  { label: 'Weak', color: 'bg-orange-500', text: 'text-orange-600' },
  { label: 'Fair', color: 'bg-yellow-500', text: 'text-yellow-600' },
  { label: 'Strong', color: 'bg-green-500', text: 'text-green-600' },
  { label: 'Very Strong', color: 'bg-emerald-600', text: 'text-emerald-600' },
];

function getContextualFeedback(result) {
  const matches = result.sequence || [];
  const findings = [];

  const hasPattern = (pattern) =>
    matches.some((match) => match.pattern === pattern);

  const addFinding = (title, explanation, recommendation) => {
    findings.push({ title, explanation, recommendation });
  };

  const dictionaryMatches = matches.filter(
    (match) => match.pattern === 'dictionary'
  );

  if (dictionaryMatches.length > 0) {
    const containsCommonPassword = dictionaryMatches.some(
      (match) => match.dictionary_name === 'passwords'
    );

    const containsName = dictionaryMatches.some((match) =>
      ['male_names', 'female_names', 'surnames'].includes(
        match.dictionary_name
      )
    );

    const usesSubstitution = dictionaryMatches.some(
      (match) => match.l33t
    );

    const usesReversedWord = dictionaryMatches.some(
      (match) => match.reversed
    );

    let explanation =
      'Your password contains a recognizable word or phrase. Familiar words can be easier for password-guessing tools to anticipate than combinations that have no obvious connection.';

    if (containsCommonPassword) {
      explanation =
        'Your password resembles a commonly used password. Attackers often try popular passwords and their predictable variations before attempting less familiar combinations.';
    } else if (containsName) {
      explanation =
        'Your password contains a pattern resembling a name. Names and personal details can sometimes be discovered through public profiles or social media.';
    }

    let recommendation =
      'Try a longer passphrase made from several unrelated words. Avoid familiar phrases, quotations and personal information.';

    if (usesSubstitution) {
      recommendation +=
        ' Simply replacing letters with similar-looking numbers or symbols does not necessarily make a familiar word difficult to guess.';
    }

    if (usesReversedWord) {
      recommendation +=
        ' Reversing a familiar word is also a predictable variation.';
    }

    addFinding('Familiar words', explanation, recommendation);
  }

  if (hasPattern('spatial')) {
    addFinding(
      'Keyboard pattern',
      'Your password follows a recognizable keyboard movement. Patterns involving nearby keys or familiar keyboard paths can be anticipated by guessing tools.',
      'Choose a combination that does not follow an obvious keyboard layout or direction.'
    );
  }

  if (hasPattern('repeat')) {
    addFinding(
      'Repeated characters or patterns',
      'Your password contains repetition. Repeating a character or group of characters increases its length, but does not necessarily add much unpredictability.',
      'Use different, unrelated words or characters instead of relying on repeated sections.'
    );
  }

  if (hasPattern('sequence')) {
    addFinding(
      'Predictable sequence',
      'Your password includes an ordered sequence, such as consecutive letters or numbers. These combinations are common in password guesses.',
      'Avoid familiar sequences and choose a less predictable combination.'
    );
  }

  if (
    matches.some(
      (match) =>
        match.pattern === 'regex' &&
        match.regex_name === 'recent_year'
    )
  ) {
    addFinding(
      'Year-based pattern',
      'Your password includes a recent year. Adding a year to a familiar word is a common password pattern and may not provide much additional protection.',
      'Avoid relying on the current year, birth years or other meaningful dates to strengthen a password.'
    );
  }

  if (hasPattern('date')) {
    addFinding(
      'Date-like pattern',
      'Your password contains a date-like combination. Birthdays and other meaningful dates may be easier to guess if someone knows personal information about you.',
      'Avoid using birthdays, anniversaries or other personally meaningful dates in passwords.'
    );
  }

  if (hasPattern('word_sequence')) {
    addFinding(
      'Related words',
      'Your password contains a recognizable sequence of related words. Ordered or familiar word combinations may be easier to anticipate.',
      'Try combining unrelated words rather than using familiar sequences such as weekdays or months.'
    );
  }

  const isWeak = result.score <= 2;

  if (findings.length === 0 && isWeak) {
    addFinding(
      'Password predictability',
      'The estimator considers this password relatively easy to guess, even though it did not identify one specific familiar pattern.',
      'Try a longer and less predictable passphrase. Avoid personal information, familiar phrases and combinations that you commonly use.'
    );
  }

  if (findings.length === 0 && !isWeak) {
    addFinding(
      'No significant patterns identified',
      'The estimator did not identify significant familiar patterns in the password. This is encouraging, although it does not prove that the password is secure.',
      'Keep it unique to one account, store it securely and avoid sharing it with anyone.'
    );
  }

  if (isWeak) {
    addFinding(
      'Make it longer',
      'Length is an important part of password strength. A short password can have fewer possible combinations than a longer, unpredictable passphrase.',
      'Consider using several unrelated words to create a longer passphrase that is easy for you to remember but difficult for others to anticipate.'
    );
  }

  return findings;
}

function PasswordStrengthChecker() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    if (!password) {
      setResult(null);
      setChecking(false);
      setError('');

      return () => {
        active = false;
      };
    }

    setChecking(true);
    setError('');

    const timeout = setTimeout(async () => {
      try {
        const assessment = await evaluatePassword(password);

        if (active) {
          setResult(assessment);
          setChecking(false);
        }
      } catch {
        if (active) {
          setResult(null);
          setChecking(false);
          setError('Unable to analyse this password. Please try again.');
        }
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [password]);

  const handleClear = () => {
    setPassword('');
    setShowPassword(false);
    setResult(null);
    setError('');
    setChecking(false);
  };

  const level = result ? strengthLevels[result.score] : null;

  const feedback = result
    ? getContextualFeedback(result)
    : [];

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100">
      <div className="mx-auto max-w-2xl space-y-6">

        <header className="space-y-2">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-400">
            Vigil Security Tools
          </p>

          <h1 className="text-3xl font-bold">
            Password Strength Checker
          </h1>

          <p className="text-slate-400">
            Evaluate how resistant a password may be to common guessing
            techniques and learn how to improve it.
          </p>
        </header>

        <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">

          <div className="space-y-2">
            <label
              htmlFor="password-input"
              className="block text-sm font-medium text-slate-200"
            >
              Enter a sample password
            </label>

            <div className="flex gap-2">
              <input
                id="password-input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Type a password to check"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck="false"
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />

              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                className="rounded-lg border border-slate-700 px-4 text-sm hover:bg-slate-800"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Analysis happens locally in your browser. Your password is
              not sent to Vigil's server.
            </p>
          </div>

          {password && (
            <button
              type="button"
              onClick={handleClear}
              className="text-sm text-indigo-400 hover:text-indigo-300"
            >
              Clear password
            </button>
          )}

          {checking && (
            <p role="status" className="text-sm text-slate-400">
              Analysing password...
            </p>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          )}

          {result && level && !checking && (
            <div className="space-y-5 border-t border-slate-800 pt-5">

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">Strength assessment</h2>

                  <span className={`font-semibold ${level.text}`}>
                    {level.label}
                  </span>
                </div>

                <div
                  className="grid grid-cols-5 gap-2"
                  role="img"
                  aria-label={`Password strength: ${level.label}`}
                >
                  {strengthLevels.map((item, index) => (
                    <div
                      key={item.label}
                      className={`h-2 rounded-full ${
                        index <= result.score
                          ? item.color
                          : 'bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {result.feedback?.warning && (
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-amber-400">
                    Estimator warning
                  </h3>

                  <p className="text-sm leading-relaxed text-slate-300">
                    {result.feedback.warning}
                  </p>
                </div>
              )}

              <div className="space-y-4">
                <h3 className="font-semibold">
                  Your password feedback
                </h3>

                {feedback.map((item, index) => (
                  <div
                    key={item.title}
                    className="space-y-2 border-l-2 border-indigo-500/60 pl-4"
                  >
                    <h4 className="text-sm font-semibold text-indigo-300">
                      {item.title}
                    </h4>

                    <p className="text-sm leading-relaxed text-slate-300">
                      {item.explanation}
                    </p>

                    <p className="text-sm leading-relaxed text-slate-400">
                      <span className="font-medium text-slate-200">
                        What you can do:
                      </span>{' '}
                      {item.recommendation}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-slate-800 pt-4">
                <h3 className="text-sm font-semibold">
                  Protect your account too
                </h3>

                <ul className="list-outside list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-400">
                  <li>
                    Use a different password for every account. A data breach
                    on one website should not expose your other accounts.
                  </li>
                  <li>
                    Consider a password manager to generate and securely
                    store unique passwords.
                  </li>
                  <li>
                    Enable multi-factor authentication wherever possible.
                    It adds another layer of protection if your password
                    is exposed.
                  </li>
                </ul>
              </div>

            </div>
          )}
        </section>

        <section
          className="space-y-2 rounded-xl border border-amber-700/50 bg-amber-950/30 p-5"
          aria-labelledby="security-warning"
        >
          <h2
            id="security-warning"
            className="font-semibold text-amber-300"
          >
            Important: No guarantee of security
          </h2>

          <p className="text-sm leading-relaxed text-amber-100/90">
            This tool estimates how resistant your password may be to
            guessing. A strong rating does not guarantee that your password
            cannot be cracked, stolen or compromised.
          </p>

          <p className="text-sm leading-relaxed text-amber-100/90">
            Even strong passwords can be exposed through phishing, malware,
            data breaches, password reuse or other attacks.
          </p>

          <p className="text-sm leading-relaxed text-amber-100/90">
            Use a unique password for every account, consider a password
            manager, and enable multi-factor authentication wherever possible.
          </p>
        </section>

      </div>
    </main>
  );
}

export default PasswordStrengthChecker;
