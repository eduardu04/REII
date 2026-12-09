/**
 * O site público (landing page) do REII. Com `NEXT_PUBLIC_SITE_URL` definido, o ecrã de entrar liga de volta ao site
 * e «Sair» leva para lá; sem a variável (desenvolvimento), fica tudo dentro da app.
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || null;
