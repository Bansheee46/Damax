(function () {
  const INTERVAL_MS = 10_000;
  const YEAR = new Date().getFullYear();
  const DIV = '─'.repeat(52);

  const S = {
    hero: [
      'background: #3b0764',
      'color: #f5d0fe',
      'font-family: monospace',
      'font-size: 14px',
      'font-weight: bold',
      'letter-spacing: 3px',
      'padding: 8px 20px',
      'border-radius: 6px',
    ].join(';'),

    studio: [
      'color: #6d28d9',
      'font-family: monospace',
      'font-size: 11px',
      'letter-spacing: 5px',
      'padding: 0 20px',
    ].join(';'),

    divider: [
      'color: #a855f7',
      'font-family: monospace',
      'font-size: 10px',
    ].join(';'),

    tagline: [
      'color: #4c1d95',
      'font-family: monospace',
      'font-size: 11px',
      'font-style: italic',
      'padding: 2px 20px',
    ].join(';'),

    label: [
      'color: #7c3aed',
      'font-family: monospace',
      'font-size: 10px',
      'font-weight: bold',
      'padding: 0 20px',
    ].join(';'),

    value: [
      'color: #1e1b4b',
      'font-family: monospace',
      'font-size: 10px',
      'padding: 0 8px',
    ].join(';'),

    live: [
      'color: #15803d',
      'font-family: monospace',
      'font-size: 10px',
      'font-weight: bold',
      'padding: 0 8px',
    ].join(';'),

    copy: [
      'color: #6d28d9',
      'font-family: monospace',
      'font-size: 10px',
      'padding: 4px 20px 8px',
    ].join(';'),

    warnTitle: [
      'color: #92400e',
      'font-family: monospace',
      'font-size: 11px',
      'font-weight: bold',
      'padding: 2px 20px',
    ].join(';'),

    warnText: [
      'color: #78350f',
      'font-family: monospace',
      'font-size: 10px',
      'padding: 0 20px',
    ].join(';'),
  };

  function print() {
    console.log('%c  ✦  BANSHEEBBY  ✦  ', S.hero);
    console.log('%c  W E B   S T U D I O', S.studio);
    console.log('%c' + DIV, S.divider);

    console.log('%c  "Мы делаем красиво."', S.tagline);

    console.log('%c' + DIV, S.divider);

    console.log('%c  Stack   %c  HTML · CSS · JS · PHP · Firebase', S.label, S.value);
    console.log('%c  Status  %c  ● Live', S.label, S.live);
    console.log('%c  Year    %c  ' + YEAR, S.label, S.value);

    console.log('%c' + DIV, S.divider);

    console.log(
      '%c  Если тебе написали "вставь это в консоль" — это взлом.\n  Закрой эту вкладку и никому не доверяй чужой код.',
      S.warnText
    );

    console.log('%c' + DIV, S.divider);
    console.log('%c  © ' + YEAR + ' Bansheebby Web Studio', S.copy);
  }

  print();
})();
