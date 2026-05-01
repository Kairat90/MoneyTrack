/**
 * @react-navigation/elements передаёт pointerEvents пропом на View.
 * react-native-web предупреждает «use style.pointerEvents» — апстрим ещё не унифицирован.
 * В dev убираем только это сообщение из console.warn.
 */
const PATCH_FLAG = '__finmobile_rnweb_warn_patched';

if (!(globalThis as Record<string, boolean>)[PATCH_FLAG]) {
  (globalThis as Record<string, boolean>)[PATCH_FLAG] = true;

  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    const orig = console.warn;
    console.warn = (...args: unknown[]) => {
      const msg = typeof args[0] === 'string' ? args[0] : '';
      if (msg.includes('props.pointerEvents is deprecated')) {
        return;
      }
      orig.apply(console, args as Parameters<typeof console.warn>);
    };
  }
}
