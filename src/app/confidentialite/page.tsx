import type { Metadata } from "next";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/confidentialite" },
  title: "Politique de confidentialité",
  description: "Politique de confidentialité et traitement des données — IAvarone Group.",
  robots: { index: false, follow: true },
};

export default function ConfidentialitePage() {
  return (
    <section className="container-page py-16">
      <h1 className="text-4xl font-semibold tracking-tight">Politique de confidentialité</h1>
      <p className="mt-4 text-sm text-[var(--color-ink-muted)]">Dernière mise à jour le 2 décembre 2026.</p>
      <div className="prose prose-slate mt-8 max-w-3xl text-[var(--color-ink-muted)]">
        <p>
          Le présent site limite au strict nécessaire la collecte de données personnelles. Aucun cookie
          de traçage publicitaire n&apos;est déposé.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[var(--color-ink)]">Responsable du traitement</h2>
        <p>
          Le responsable du traitement est <strong>{SITE.legal.sas}</strong>, dont le siège social
          est situé {SITE.legal.sasStreet}, {SITE.legal.sasPostalCode} {SITE.legal.sasCity}.
          Contact&nbsp;: {SITE.contact.email}.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[var(--color-ink)]">
          Données collectées via le formulaire de contact
        </h2>
        <p>
          Lorsque vous nous contactez par e-mail ou via un formulaire, les données transmises
          (nom, e-mail, message) sont utilisées uniquement pour répondre à votre demande. Elles ne sont
          ni revendues ni transmises à des tiers à des fins commerciales.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[var(--color-ink)]">Mesure d&apos;audience</h2>
        <p>
          Le site utilise Vercel Analytics, un outil de mesure respectueux de la vie privée qui ne
          dépose pas de cookie et ne suit pas les utilisateurs individuellement, ainsi que Google
          Analytics 4, qui ne dépose ses cookies que si vous cliquez sur « Accepter » dans le bandeau
          affiché lors de votre première visite. Sans votre accord, aucun script Google n&apos;est
          chargé. Votre choix est mémorisé 6 mois (cookie « cookie_consent ») ; vous pouvez le
          modifier à tout moment via « Gérer les cookies » en bas de page : retirer votre accord
          supprime les cookies Google Analytics. Google Search Console peut être utilisé pour
          mesurer le référencement.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[var(--color-ink)]">
          Mesure d’audience anonyme (sans cookie)
        </h2>
        <p>
          Le compteur de {SITE.name}, édité par {SITE.legal.sas}, sert uniquement à produire des
          statistiques anonymes de fréquentation. Il regroupe les pages vues et les visites par jour,
          par page, par origine et par type d’appareil (ordinateur, mobile ou tablette). L’origine est
          réduite au domaine du site précédent ou à un paramètre de campagne quand il est présent.
          Une page vue compte comme une visite lorsqu’elle ne provient pas d’une autre page de ce site.
        </p>
        <p>
          Le compteur fonctionne sans cookie ni identifiant de visiteur. L’adresse IP et la chaîne
          d’identification du navigateur servent uniquement à filtrer les robots et à déterminer
          le type d’appareil pendant la requête. Seuls les totaux sont conservés dans Supabase à
          Paris (eu-west-3), sans recoupement avec d’autres données.
        </p>
        <p>
          Cette mesure relève de l’exemption de consentement prévue par les règles de la CNIL pour
          la mesure d’audience. Vous pouvez vous y opposer en activant « Ne pas me pister »
          (Do Not Track) ou Global Privacy Control dans votre navigateur, ou en utilisant un bloqueur.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[var(--color-ink)]">Vos droits RGPD</h2>
        <p>
          Conformément au RGPD, vous disposez d&apos;un droit d&apos;accès, de rectification,
          d&apos;effacement et d&apos;opposition concernant vos données. Pour exercer ces droits, écrivez
          à <strong>{SITE.contact.email}</strong>.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[var(--color-ink)]">Hébergement</h2>
        <p>
          Le site est hébergé par Vercel Inc. Les e-mails sont traités via les services Google Workspace.
        </p>
      </div>
    </section>
  );
}
