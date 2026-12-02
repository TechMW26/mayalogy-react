import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const funnelPath = new URL('../public/js/funnel.js', import.meta.url);
const onboardingPath = new URL('../public/js/onboarding.js', import.meta.url);
const utilsPath = new URL('../public/js/utils.js', import.meta.url);
const numerologyPath = new URL('../public/js/numerology.js', import.meta.url);

test('pre-login journey limits questions and avoids manufactured certainty', async () => {
  const source = await readFile(funnelPath, 'utf8');
  const beginJourney = source.slice(source.indexOf('async beginJourney()'), source.indexOf('// ============================================================\n    //  PROGRESS METER'));

  assert.doesNotMatch(beginJourney, /getAdaptiveQuestionForStage\('q3_money'/);
  assert.doesNotMatch(beginJourney, /getAdaptiveQuestionForStage\('q4_relationship'/);
  assert.doesNotMatch(beginJourney, /showMiniCheck\(/);
  assert.match(source, /timedChartClaimsAllowed/);
  assert.match(source, /Keep CALCULATED facts, USER-STATED answers, and interpretation distinct/);
  assert.match(source, /Invented past events, diagnoses, and life incidents are forbidden/);
  assert.match(source, /Save your reading and continue/);
  assert.doesNotMatch(beginJourney, /shared what they see/);
});

test('onboarding keeps surname optional and validates a real non-future date', async () => {
  const source = await readFile(onboardingPath, 'utf8');
  assert.match(source, /Last name \(optional\)/);
  assert.match(source, /prefer_not_to_say/);
  assert.doesNotMatch(source, /Please enter your last name/);
  assert.match(source, /date\.getFullYear\(\) >= 1900/);
  assert.match(source, /date <= new Date\(\)/);
});

test('onboarding date and time use in-house scroll spindles', async () => {
  const source = await readFile(onboardingPath, 'utf8');
  assert.doesNotMatch(source, /<input type="(?:date|time)"/);
  assert.match(source, /_renderSpindlePicker\('date'/);
  assert.match(source, /_renderSpindlePicker\('time'/);
  assert.match(source, /data-field="\$\{field\}"/);
  assert.match(source, /maya-spindle__option/);
  assert.match(source, /window\.AudioContext \|\| window\.webkitAudioContext/);
  assert.match(source, /now\.getFullYear\(\)/);
  assert.match(source, /now\.getHours\(\)/);
  assert.match(source, /translate3d\(0, \$\{correctionY\.toFixed\(2\)\}px, \$\{depth\.toFixed\(2\)\}px\) rotateX/);
  assert.match(source, /Math\.cos\(radians\)/);
  assert.doesNotMatch(source, /getBoundingClientRect\(\)\.height \|\| 44/);
  assert.match(source, /getPropertyValue\('--spindle-row'\)/);
});

test('guide cards stay still and unlock voice preview on the first gesture', async () => {
  const onboarding = await readFile(onboardingPath, 'utf8');
  const utils = await readFile(utilsPath, 'utf8');

  assert.match(onboarding, /Who would you feel most comfortable talking to\?/);
  assert.match(onboarding, /Continue with \$\{label\}/);
  assert.match(utils, /Listen to \$\{guideName\}/);
  assert.doesNotMatch(utils, /ring\.innerHTML\s*=/);
  assert.match(utils, /pointerdown[^\n]+unlockAudio\(\)/);
  assert.match(utils, /touchstart[^\n]+unlockAudio\(\)/);
  assert.match(utils, /e\.preventDefault\(\); e\.stopPropagation\(\)/);
  assert.match(utils, /resumeContext\?\.\(\)/);
  assert.match(utils, /await voice\.speakFallback\?\.\(/);
});

test('numerology uses normalized letters and rejects invalid inputs', async () => {
  const source = `${await readFile(numerologyPath, 'utf8')}\n;globalThis.__MayaNumerology = MayaNumerology;`;
  const context = {
    MAYA_CONFIG: {
      NUMEROLOGY: {
        PYTHAGOREAN_VALUES: Object.fromEntries('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((letter, index) => [letter, (index % 9) + 1])),
        VOWELS: ['A', 'E', 'I', 'O', 'U'],
        MASTER_NUMBERS: [11, 22, 33],
      },
    },
    window: {
      MayaAstrology: {
        parseDate(value) {
          const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
          if (!match) return null;
          const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
          return date.getFullYear() === Number(match[1])
            && date.getMonth() === Number(match[2]) - 1
            && date.getDate() === Number(match[3]) ? date : null;
        },
      },
    },
  };
  context.MayaAstrology = context.window.MayaAstrology;
  vm.createContext(context);
  vm.runInContext(source, context);

  const calculator = context.__MayaNumerology;
  assert.equal(calculator.calculateDestinyNumber('José'), 4);
  assert.equal(calculator.calculateSoulUrge('José'), 11);
  assert.equal(calculator.calculateAll('José', '1990-01-01').lifePath, 3);
  assert.throws(() => calculator.calculateAll('', '1990-01-01'), /name spelling/i);
  assert.throws(() => calculator.calculateAll('José', '1990-02-31'), /valid birth date/i);
});
