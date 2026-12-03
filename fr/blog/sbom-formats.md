---
title: "CycloneDX et SPDX : deux formats pour un même SBOM"
description: "Un SBOM est écrit dans un format standard, presque toujours CycloneDX ou SPDX. D'où vient chacun, le même SBOM dans les deux, ce qui les distingue, ce qu'exigent les réglementations, et ce qui se perd à la conversion."
date: 2026-12-03
order: 1
---

Un [SBOM](/fr/blog/sbom/) n'est utile que si des outils peuvent le lire : l'outil qui le génère, la plateforme qui le stocke, le scanner qui le corrèle avec les bases de vulnérabilités, et le client ou l'autorité qui le reçoit. Pour cela, il doit être écrit dans un format standard. Deux formats couvrent la quasi-totalité des usages réels : CycloneDX et SPDX.

Ils décrivent la même chose, mais ne viennent pas du même endroit et ne sont pas organisés de la même façon. Cet article présente l'origine de chacun, montre le même SBOM dans les deux formats, puis ce qui les distingue, ce qu'exigent les réglementations, et ce qui se perd quand on convertit de l'un à l'autre.

## Deux formats, deux origines

**SPDX** (Software Package Data Exchange) a été lancé en 2010 par la Linux Foundation, pour échanger les informations de licence des paquets open source. Son premier usage était la conformité des licences : savoir de quelles licences un produit est composé, et quelles obligations elles entraînent. La version 2.2.1 est devenue une norme internationale, [ISO/IEC 5962:2021](https://www.iso.org/standard/81870.html). La version 3.0, publiée en 2024, est une refonte en profondeur du format.

**CycloneDX** a été créé en 2017 au sein de l'OWASP, pour des usages de sécurité : identifier les composants pour retrouver leurs vulnérabilités. Il vient du même écosystème que [Dependency-Track](https://dependencytrack.org/), la plateforme de l'OWASP qui analyse les SBOM. Il est normalisé par Ecma International sous le nom [ECMA-424](https://ecma-international.org/publications-and-standards/standards/ecma-424/), dont la deuxième édition correspond à la [version 1.7](https://cyclonedx.org/news/cyclonedx-v1.7-released), publiée en octobre 2025.

Au fil des années, chaque format a gagné du terrain sur celui de l'autre : SPDX a ajouté des champs de sécurité, et CycloneDX gère les licences. Les deux peuvent s'écrire en JSON, le choix le plus courant aujourd'hui, et dans d'autres sérialisations comme XML.

## Le même SBOM dans les deux formats

L'[article sur les SBOM](/fr/blog/sbom/#un-petit-exemple) montrait un court SBOM CycloneDX pour une application web fictive, `example-app` 1.4.0, qui dépend de Flask, qui dépend lui-même de Jinja2. Voici le même SBOM en SPDX 2.3, la version que la plupart des outils produisent encore :

```json
{
  "spdxVersion": "SPDX-2.3",
  "dataLicense": "CC0-1.0",
  "SPDXID": "SPDXRef-DOCUMENT",
  "name": "example-app-1.4.0",
  "documentNamespace": "https://example.com/spdx/example-app-1.4.0",
  "creationInfo": {
    "created": "2026-11-26T10:00:00Z",
    "creators": ["Organization: Example Corp"]
  },
  "packages": [
    {
      "SPDXID": "SPDXRef-example-app",
      "name": "example-app",
      "versionInfo": "1.4.0",
      "supplier": "Organization: Example Corp",
      "downloadLocation": "NOASSERTION",
      "filesAnalyzed": false
    },
    {
      "SPDXID": "SPDXRef-flask",
      "name": "flask",
      "versionInfo": "3.0.3",
      "downloadLocation": "NOASSERTION",
      "filesAnalyzed": false,
      "externalRefs": [
        {
          "referenceCategory": "PACKAGE-MANAGER",
          "referenceType": "purl",
          "referenceLocator": "pkg:pypi/flask@3.0.3"
        }
      ]
    },
    {
      "SPDXID": "SPDXRef-jinja2",
      "name": "jinja2",
      "versionInfo": "3.1.4",
      "downloadLocation": "NOASSERTION",
      "filesAnalyzed": false,
      "externalRefs": [
        {
          "referenceCategory": "PACKAGE-MANAGER",
          "referenceType": "purl",
          "referenceLocator": "pkg:pypi/jinja2@3.1.4"
        }
      ]
    }
  ],
  "relationships": [
    {
      "spdxElementId": "SPDXRef-DOCUMENT",
      "relationshipType": "DESCRIBES",
      "relatedSpdxElement": "SPDXRef-example-app"
    },
    {
      "spdxElementId": "SPDXRef-example-app",
      "relationshipType": "DEPENDS_ON",
      "relatedSpdxElement": "SPDXRef-flask"
    },
    {
      "spdxElementId": "SPDXRef-flask",
      "relationshipType": "DEPENDS_ON",
      "relatedSpdxElement": "SPDXRef-jinja2"
    }
  ]
}
```

L'information est la même, organisée autrement :

| | CycloneDX | SPDX 2.3 |
| --- | --- | --- |
| Produit décrit | `metadata.component` | un paquet, relié au document par `DESCRIBES` |
| Composants | `components` | `packages` |
| Identifiant interne | `bom-ref` | `SPDXID` |
| PURL | champ `purl` | entrée de `externalRefs` |
| Version | `version` | `versionInfo` |
| Dépendances | `dependencies` (`ref`, `dependsOn`) | `relationships` (`DEPENDS_ON` et autres) |
| Auteur et date | `metadata.authors`, `metadata.timestamp` | `creationInfo` |

SPDX exige aussi quelques champs hérités de ses origines : la licence du document lui-même (`dataLicense`), un espace de noms unique pour le document, et un emplacement de téléchargement pour chaque paquet, qui peut valoir `NOASSERTION` quand il est inconnu.

## Ce qui les distingue

**Le périmètre.** CycloneDX décrit plus que du logiciel. Ses types de composants incluent `firmware` et `device`, et le format couvre aussi les services, les actifs cryptographiques (CBOM), les modèles de machine learning, et les informations de vulnérabilité : un document CycloneDX peut porter des déclarations [VEX](https://cyclonedx.org/capabilities/vex/) indiquant si un produit est impacté ou non par une vulnérabilité. SPDX va plus loin sur les licences et les fichiers : expressions de licence, mentions de copyright, informations au niveau de chaque fichier. Ses identifiants de licence, la [SPDX License List](https://spdx.org/licenses/), sont si répandus que CycloneDX les utilise aussi.

**Les relations.** CycloneDX a un seul graphe de dépendances : chaque composant liste les composants dont il dépend. SPDX a des relations typées : `DEPENDS_ON`, mais aussi `CONTAINS`, `DEV_DEPENDENCY_OF`, `GENERATED_FROM` et bien d'autres. C'est plus expressif, mais deux outils n'utilisent pas toujours les mêmes types pour la même situation, ce qui rend les documents plus difficiles à comparer.

**Les versions.** CycloneDX a évolué en ajoutant des champs d'une version à l'autre, avec la même structure d'ensemble. SPDX 3.0 est un autre modèle : tout y est un élément, organisé en profils (core, software, security, licensing, AI…), et la sérialisation JSON est du JSON-LD. Un document SPDX 2.3 et un document SPDX 3.0 ne sont pas lus par le même code, et les outils sont encore en transition de l'un à l'autre. Avant d'envoyer un SBOM, il vaut mieux vérifier quelle version le destinataire sait lire, et pas seulement quel format.

## Ce qu'exigent les réglementations

Aucune réglementation ne tranche entre les deux :

- En 2021, les [éléments minimaux](https://www.ntia.gov/report/2021/minimum-elements-software-bill-materials-sbom) de la NTIA citaient trois formats acceptables : SPDX, CycloneDX et les balises SWID. Conçues pour identifier les logiciels installés, les balises SWID sont rarement utilisées pour les SBOM.
- Le [Cyber Resilience Act](/fr/blog/cyber-resilience-act/) demande un SBOM dans un format couramment utilisé et lisible par machine, sans en nommer aucun. La Commission peut préciser le format plus tard par un acte d'exécution.
- En Allemagne, la [TR-03183-2](https://www.bsi.bund.de/EN/Themen/Unternehmen-und-Organisationen/Standards-und-Zertifizierung/Technische-Richtlinien/TR-nach-Thema-sortiert/tr03183/TR-03183_node.html) du BSI est plus précise : dans sa version 2.1.0, elle accepte CycloneDX à partir de la version 1.6 ou SPDX à partir de la version 3.0.1, en JSON ou en XML.

Ce dernier point compte en pratique : un SBOM SPDX 2.3, ce que produisent beaucoup d'outils aujourd'hui, n'atteint pas la version minimale du BSI, alors qu'un SBOM CycloneDX 1.6 l'atteint.

## Convertir d'un format à l'autre

Comme les deux formats coexistent, il faut souvent convertir : un client demande du SPDX, une plateforme ne lit que du CycloneDX. Des outils comme [cyclonedx-cli](https://github.com/CycloneDX/cyclonedx-cli) ou [protobom](https://github.com/protobom/protobom), de l'OpenSSF, convertissent de l'un à l'autre. La documentation de cyclonedx-cli prévient que des informations peuvent être perdues, et on comprend vite pourquoi :

- ce qui n'a pas d'équivalent dans le format cible disparaît : les déclarations VEX, les services ou les composants matériels vers SPDX, certains types de relations ou les informations au niveau des fichiers vers CycloneDX ;
- les relations typées de SPDX doivent être ramenées à un seul graphe de dépendances, ou l'inverse, et la correspondance n'est pas toujours évidente ;
- des champs qui se ressemblent n'ont pas toujours le même sens, comme le fournisseur, l'auteur ou la licence.

Convertir vers un format plus simple, comme un tableur, fait perdre encore davantage. Et convertir dans l'autre sens ne fait pas revenir ce qui a été perdu : un outil peut transformer un CSV en document CycloneDX valide, mais il ne peut pas inventer les identifiants ou les dépendances absents du CSV.

## En pratique

Je travaille principalement avec CycloneDX. Avec l'arrivée des nouvelles exigences de conformité, c'était le choix le plus simple : il est produit par les outils courants, lu nativement par Dependency-Track, et pensé pour les usages de sécurité qui sont ceux d'un PSIRT.

Les SBOM que je reçois des fournisseurs ne sont pas toujours dans ce format, ni toujours dans leur forme d'origine :

- **Du CycloneDX, mais modifié.** Beaucoup sont passés par une plateforme comme Dependency-Track avant de me parvenir. Une telle plateforme ne restitue pas le fichier d'origine : elle génère un nouveau SBOM à partir de ses propres données, comme le montre le test ci-dessous.
- **Du CSV.** Surtout pour les produits matériels et les firmwares, certains fournisseurs envoient encore leur liste de composants sous forme de tableur.

Pour le vérifier sur un cas concret, j'ai importé un petit SBOM de test dans Dependency-Track 5.2.1, l'une de ses dernières versions, puis je l'ai exporté à nouveau. Ce SBOM de test reprenait l'exemple de cet article en CycloneDX 1.6, avec Werkzeug et Requests en plus et le plus de champs renseignés possible. Les composants sont ressortis intacts : fournisseur, version, empreinte, licence, PURL, CPE, références externes et graphe de dépendances. Ce qui a changé, c'est tout ce qui identifie le document lui-même :

| | SBOM d'origine | Après l'export |
| --- | --- | --- |
| `specVersion` | 1.6 | 1.5 |
| `serialNumber` | fixé au build | nouveau à chaque export |
| `metadata.timestamp` | date du build | date de l'export |
| `metadata.tools` | l'outil qui l'a généré | Dependency-Track |
| `lifecycles`, `properties` | phase de build, identifiant du build, commit | supprimés |
| `bom-ref` | nom du produit et PURL | nouveaux UUID à chaque export |

Pour celui qui reçoit un tel fichier, cela a trois conséquences :

- **La provenance est perdue.** Plus rien n'indique quel build le SBOM décrit, quand il a été généré, ni avec quel outil.
- **La version baisse.** Un SBOM CycloneDX 1.6 ressort en 1.5, sous le minimum du BSI cité plus haut.
- **Les références ne correspondent plus.** Un document VEX qui désigne des composants du SBOM d'origine par leur `bom-ref`, ou par un BOM-Link construit à partir du `serialNumber`, ne trouve plus rien dans l'export. Deux exports du même projet ne peuvent même pas être rapprochés entre eux.

Ce n'est pas un bug. Dependency-Track est une plateforme d'analyse : elle stocke les composants dans son propre modèle et construit un nouveau document à la demande. Mais un SBOM exporté d'une telle plateforme n'est plus le SBOM du fournisseur : mieux vaut demander le fichier tel qu'il a été généré, et le conserver à côté de la plateforme.

J'ai converti dans les deux sens, et les pertes sont réelles. De CycloneDX vers CSV, ce qui disparaît en premier est justement ce qui compte le plus pour la gestion des vulnérabilités : les identifiants de composants comme les PURL et les CPE, les dépendances entre composants, et la plupart des métadonnées. De CSV vers CycloneDX, le format est facile à produire, mais l'information manquante est difficile à retrouver : un nom de composant et une version ne suffisent souvent pas à savoir exactement de quel composant il s'agit, et l'identifier correctement peut prendre plus de temps que la conversion elle-même.

## Lequel choisir

Dans la plupart des cas, le choix est fait par d'autres : par les outils déjà en place, par ce que demandent les clients, et par des référentiels comme la TR-03183 du BSI. Quelques repères peuvent tout de même aider :

- **Pour la gestion des vulnérabilités**, CycloneDX est souvent le plus simple : il est largement pris en charge par les outils de sécurité, et il peut porter les informations VEX dans le même format.
- **Pour la conformité des licences**, SPDX reste la référence, et ses identifiants de licence sont utilisés partout.
- **Choisir une version, pas seulement un format** : CycloneDX 1.6 ou SPDX 3.0.1 pour atteindre le minimum du BSI, et vérifier ce que le destinataire sait lire.
- **Accepter les deux** pour les SBOM reçus des fournisseurs, et convertir le moins possible.

Le format compte moins que le contenu. Un SBOM CycloneDX ou SPDX sans identifiants ni dépendances est valide, mais il ne dira pas à un PSIRT si un produit est impacté.

## En bref

CycloneDX et SPDX décrivent la même chose : les composants d'un produit, leurs identifiants et leurs relations. SPDX vient de la conformité des licences et est une norme ISO ; CycloneDX vient de la sécurité et est une norme Ecma. Les réglementations acceptent les deux, mais avec des versions minimales. Convertir de l'un à l'autre, et surtout vers ou depuis des formats plus simples comme le CSV, fait perdre des informations difficiles à retrouver : le meilleur SBOM reste celui produit à la source, dans un format que le destinataire sait lire.
