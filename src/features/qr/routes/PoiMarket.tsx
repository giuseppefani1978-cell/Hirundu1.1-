import { bt } from "../i18n/bonusLocale";
import { withBase } from "../../../utils/basePath.js";
import { DISCOVERY_CARDS } from "../../bonus/discoveryCards";
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import QrBadge from "../components/QrBadge";
import { BONUS_MAPS, type BonusKey } from "../../bonus/bonusData";
import {
  findPartnerById,
  getPartnerVerificationStatus,
  type Partner,
  type PartnerCategory,
  type PartnerReward,
} from "../services/partners";
import { getEnrichedPois, type EnrichedPoi } from "../services/pois";
import "./PoiMarket.css";

interface MarketEntry {
  partner: Partner;
  poi?: EnrichedPoi;
}

const CATEGORY_LABELS: Record<PartnerCategory, string> = {
  get monument() { return bt("Monument") },
  get restaurant() { return bt("Restaurant") },
  get bar() { return bt("Bar") },
  get hotel() { return bt("Hôtel") },
  get shop() { return bt("Boutique") },
  get beach() { return bt("Plage") },
};

export default function PoiMarket() {
  const { id } = useParams();
  const navigate = useNavigate();
  const city = id?.toLowerCase() as BonusKey;
  const key: BonusKey = Object.hasOwn(BONUS_MAPS, city) ? city : 'otranto';
  const [filter, setFilter] = useState<PartnerCategory | 'all'>('all');
  const cfg = BONUS_MAPS[key] ?? BONUS_MAPS.otranto;

  const allPois = useMemo(() => getEnrichedPois(), []);
  const entries = useMemo<MarketEntry[]>(() => {
    const ids = cfg.partnerIds ?? [];
    if (!ids.length) return [];
    return ids
      .map((partnerId): MarketEntry | undefined => {
        const partner = findPartnerById(partnerId);
        if (!partner) return undefined;
        const poi = allPois.find((p) => p.partner?.id === partner.id);
        return { partner, poi } satisfies MarketEntry;
      })
      .filter((entry): entry is MarketEntry => Boolean(entry));
  }, [allPois, cfg.partnerIds]);

  const categories = [...new Set(entries.map(entry=>entry.partner.type))];
  const visible = filter==='all' || !categories.includes(filter) ? entries : entries.filter(e=>e.partner.type===filter);
  const goToMap = (pin?:string) => navigate(`/poi/${key}/realmap`+(pin?'?pin='+encodeURIComponent(pin):''));

  return (
    <section className="app-section poi-market">
      <header className="h14-banner" style={{backgroundImage:'url("'+withBase('assets/'+DISCOVERY_CARDS[key].image)+'")'}}>
        <h1 className="poi-market__title"><small>{bt("Marché & Souvenirs")}</small>{cfg.title}</h1>
        <button type="button" className="app-button" onClick={()=>goToMap()}>{bt("Voir la carte")}</button>
      </header>
      <p className="poi-market__subtitle">{bt("Catalogue de démonstration. Aucun partenariat ni avantage réel confirmé.")}</p>
      {entries.length>0 && <div className="h14-filters">
        <button type="button" aria-pressed={visible===entries} onClick={()=>setFilter('all')}>{bt("Tous")} · {entries.length}</button>
        {categories.map(category=><button type="button" key={category} aria-pressed={filter===category} onClick={()=>setFilter(category)}>{CATEGORY_LABELS[category]}</button>)}
      </div>}

      {!entries.length ? (
        <div className="surface-card poi-market__empty" role="status">{bt("Aucun partenaire n’est encore défini pour cette carte.")}</div>
      ) : (
        <div className="poi-market__grid">
          {visible.map((entry) => (
            <PartnerCard key={entry.partner.id} entry={entry} onOpenMap={()=>goToMap(entry.poi?.id??entry.partner.id)} />
          ))}
        </div>
      )}
    </section>
  );
}

interface PartnerCardProps {
  entry: MarketEntry;
  onOpenMap: () => void;
}

function PartnerCard({ entry, onOpenMap }: PartnerCardProps) {
  const { partner, poi } = entry;
  const tone: "info" | "success" = partner.reward.type === "bonus" ? "success" : "info";

  return (
    <article className="surface-card poi-market__card">
      <header className="poi-market__card-header">
        <div>
          <h2 className="poi-market__card-title">{partner.name}</h2>
          <span className="poi-market__card-type">{CATEGORY_LABELS[partner.type]}</span>
        </div>
        <span className="poi-market__qr-id">
          {getPartnerVerificationStatus(partner) === "confirmed"
            ? partner.qr_id
            : getPartnerVerificationStatus(partner) === "listed"
              ? bt("Commerce référencé")
              : bt("QR de démonstration")}
        </span>
      </header>

      <QrBadge
        icon={partner.reward.type === "bonus" ? "🎁" : partner.reward.type === "stars" ? "⭐" : "🏆"}
        title={rewardTitle(partner.reward)}
        subtitle={rewardSubtitle(partner.reward)}
        tone={tone}
      />
      <details className="h14-terms"><summary>{bt("QR à scanner")}</summary><p className="poi-market__card-description">
        {getPartnerVerificationStatus(partner) === "confirmed"
          ? bt(partner.description)
          : getPartnerVerificationStatus(partner) === "listed"
            ? bt("Commerce référencé ; aucun partenariat ni avantage n’est confirmé.")
            : bt("Scénario de démonstration uniquement ; ce contenu ne constitue ni un partenariat ni une offre réelle.")}
      </p>

      <dl className="poi-market__details">
        {poi ? (
          <div>
            <dt>{bt("Localisation")}</dt>
            <dd>
              {poi.label}
              <span aria-hidden> · </span>
              {poi.lat.toFixed(4)} / {poi.lng.toFixed(4)}
            </dd>
          </div>
        ) : null}
        <div>
          <dt>{bt("QR à scanner")}</dt>
          <dd>
            {getPartnerVerificationStatus(partner) === "confirmed"
              ? partner.qr_id
              : getPartnerVerificationStatus(partner) === "listed"
                ? bt("Non disponible — partenariat non confirmé")
                : bt("Code de démonstration")}
          </dd>
        </div>
      </dl></details>

      <div className="poi-market__card-actions">
        <button type="button" className="app-button app-button--ghost" onClick={onOpenMap}>{bt("Voir sur la carte")} →</button>
      </div>
    </article>
  );
}

function rewardTitle(reward: PartnerReward): string {
  switch (reward.type) {
    case "stars":
      return `${bt("Étoiles à gagner")} : ${reward.value}`;
    case "score":
      return `${bt("Points de score")} : +${reward.value}`;
    case "bonus":
      return `${reward.value}× ${reward.item}`;
    default:
      return bt("Récompense partenaire");
  }
}

function rewardSubtitle(reward: PartnerReward): string {
  switch (reward.type) {
    case "stars":
      return bt("Fais progresser ta guilde dans la chasse au trésor.");
    case "score":
      return bt("Ajoute du score à ton équipe principale.");
    case "bonus":
      return bt("Débloque un bonus utilisable en jeu.");
    default:
      return bt("Avantage fourni par le partenaire.");
  }
}
