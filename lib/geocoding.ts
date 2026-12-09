import "server-only";

// geocodificacao gratuita via Nominatim (OpenStreetMap) - timeout curto de proposito:
// se o servico externo demorar, a vaga ainda e criada (so sem coordenada), nunca trava o cadastro
export async function geocodificarCidade(cidade: string): Promise<{ latitude: number; longitude: number } | null> {
  if (!cidade || cidade.trim().length < 2) return null;

  try {
    const url =
      "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=" +
      encodeURIComponent(cidade);

    const resposta = await fetch(url, {
      headers: { "User-Agent": "VagasNaRede/1.0 (contato via vagasnarede.com.br)" },
      signal: AbortSignal.timeout(5000),
    });
    if (!resposta.ok) return null;

    const dados = await resposta.json();
    if (!dados[0]) return null;

    return { latitude: parseFloat(dados[0].lat), longitude: parseFloat(dados[0].lon) };
  } catch {
    return null;
  }
}
