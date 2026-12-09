import Image from "next/image";

/**
 * A foto do imóvel. A API não guarda fotos: todas as que o app mostra são ilustrativas, e a legenda diz-o.
 * `tamanho`: `s` (cartão do imóvel), `m` (lista) ou `l` (largura toda).
 */
export function FotoImovel({
  tamanho = "s",
  src = "/imagens/fachada-imovel.jpg",
  alt = "Fachada de um prédio de habitação",
  legenda = true,
  prioridade = false,
  className = "",
}: {
  tamanho?: "s" | "m" | "l";
  src?: string;
  alt?: string;
  legenda?: boolean;
  prioridade?: boolean;
  className?: string;
}) {
  return (
    <div className={`foto ${tamanho} ${className}`}>
      <Image src={src} alt={`${alt} (imagem ilustrativa)`} fill sizes={tamanho === "l" ? "(max-width: 760px) 100vw, 400px" : "(max-width: 760px) 100vw, 208px"} priority={prioridade} />
      {legenda ? <span className="ilustrativa">Imagem ilustrativa</span> : null}
    </div>
  );
}
