export async function downloadWholeGameHtml(): Promise<void> {
  const response = await fetch('/pueblo-de-los-muertos-game.html', {
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Export failed with HTTP ${response.status}`);
  }
  const html = await response.text();
  if (html.length < 100_000 || !html.includes('PuebloDeLosMuertosApp')) {
    throw new Error('Standalone HTML bundle was not generated.');
  }

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Pueblo_de_los_Muertos_Game.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
