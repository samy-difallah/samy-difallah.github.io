---
title: "CPE et PURL : deux façons de nommer un composant"
description: "Un scanner ne retrouve les vulnérabilités d'un composant que si celui-ci est nommé comme le nomment les bases de vulnérabilités. Ce que sont les CPE et les PURL, comment ils sont construits, quelles bases les utilisent, et ce qui se passe quand un SBOM n'a ni l'un ni l'autre."
date: 2026-12-07
order: 1
---

Un [SBOM](/fr/blog/sbom/) liste les composants d'un produit. Pour savoir si le produit est impacté par une vulnérabilité, il faut ensuite retrouver chacun de ces composants dans les [bases de vulnérabilités](/fr/blog/vulnerability-databases/). Un nom et une version suffisent rarement : un même nom peut désigner plusieurs composants différents, et un même composant peut porter des noms différents selon l'endroit où on le cherche.

C'est le rôle des identifiants. Deux d'entre eux sont utilisés presque partout : le CPE, qui vient de NVD, et le PURL, qui vient des gestionnaires de paquets. Cet article explique comment chacun est construit, quelles bases les utilisent, comment les outils s'en servent, et ce qui se passe quand un SBOM n'a ni l'un ni l'autre.

## Pourquoi un nom ne suffit pas

Prenons Jinja2, le moteur de templates de l'exemple de l'[article sur les SBOM](/fr/blog/sbom/#un-petit-exemple). Selon l'endroit où on le cherche, il ne porte pas le même nom :

- sur PyPI, l'index des paquets Python, le paquet s'appelle `jinja2` ;
- dans NVD, le produit s'appelle `jinja`, et son éditeur est `palletsprojects`, l'organisation qui le maintient, dont le nom n'apparaît nulle part dans le paquet ;
- dans Debian, le paquet s'appelle `python3-jinja2`, et sa version porte un suffixe propre à Debian.

L'inverse arrive aussi : deux composants sans rapport peuvent porter le même nom. Un paquet `json` existe à la fois sur npm, pour JavaScript, et sur RubyGems, pour Ruby. Ils n'ont rien en commun à part leur nom, et une vulnérabilité dans l'un ne dit rien de l'autre.

Un scanner qui n'a que `jinja2` et `3.1.4` doit deviner. Un identifiant lève l'ambiguïté, à condition de suivre la même convention que la base avec laquelle il est corrélé.

## Le CPE : la nomenclature de NVD

Le CPE (Common Platform Enumeration) a été créé au MITRE, puis repris par le NIST. Sa version actuelle, la 2.3, a été publiée en 2011 dans le [NISTIR 7695](https://csrc.nist.gov/publications/detail/nistir/7695/final). Un CPE est une chaîne de onze champs après le préfixe `cpe:2.3` :

```text
cpe:2.3:a:palletsprojects:jinja:3.1.4:*:*:*:*:*:*:*
        │ │               │     │
        │ │               │     └── version
        │ │               └── produit
        │ └── éditeur
        └── type : a (application), o (système d'exploitation) ou h (matériel)
```

Les champs restants (mise à jour, édition, langue, logiciel cible, matériel cible…) sont rarement utilisés, et `*` signifie « n'importe quelle valeur ».

Les CPE sont ce que NVD utilise pour indiquer quels produits une CVE impacte. Chaque fiche CVE analysée par NVD contient une configuration : un ou plusieurs CPE, avec des plages de versions. Pour la [CVE-2024-22195](https://nvd.nist.gov/vuln/detail/CVE-2024-22195), une faille de cross-site scripting dans le filtre `xmlattr` de Jinja, il s'agit du produit `palletsprojects:jinja`, dans les versions antérieures à 3.1.3. Un scanner qui connaît le CPE d'un composant peut alors comparer sa version à ces plages. NVD maintient aussi le [dictionnaire CPE](https://nvd.nist.gov/products/cpe), la liste officielle des CPE connus.

Le CPE a deux points forts. Il couvre tout, y compris les systèmes d'exploitation et le matériel : un routeur, le firmware d'un automate ou une application commerciale peuvent avoir un CPE, même s'ils ne sont distribués par aucun gestionnaire de paquets. Et c'est l'identifiant utilisé par NVD, qui reste la base de référence pour de nombreux outils.

Il a aussi des limites nettes :

- **Les noms ne sont pas prévisibles.** L'éditeur et le produit sont choisis à la création du CPE, et ne correspondent pas toujours aux noms que voit un développeur ou un outil. Rien dans le paquet `jinja2` 3.1.4 de PyPI n'indique que son CPE est `palletsprojects:jinja`. Les outils qui génèrent des CPE à partir d'un nom de paquet doivent deviner, et se trompent souvent.
- **Il dépend de quelqu'un qui l'attribue.** Un CPE n'est utile que si la base l'a ajouté à ses fiches de vulnérabilité. Depuis avril 2026, NVD n'[enrichit](https://www.nist.gov/news-events/news/2026/04/nist-updates-nvd-operations-address-record-cve-growth) plus toutes les CVE : elle traite en priorité celles du catalogue KEV de la CISA, celles qui impactent des logiciels utilisés par l'administration fédérale américaine, et les logiciels critiques. Les autres sont ajoutées dans NVD, mais sans CPE, sauf si le CNA qui a publié la CVE les a fournis.
- **Il ne dit pas d'où vient le composant.** Un même CPE couvre le projet amont et toutes les distributions qui le reconditionnent, ce qui ne tient pas compte des correctifs rétroportés.

## Le PURL : l'adresse dans le gestionnaire de paquets

Le PURL (Package URL) a été créé en 2017 par Philippe Ombredanne, pour [ScanCode](https://github.com/aboutcode-org/scancode-toolkit), un outil qui identifie les paquets et les licences dans du code source. L'idée est simple : au lieu d'inventer un nom, reprendre celui que le paquet porte déjà dans son gestionnaire de paquets. Depuis décembre 2025, sa syntaxe est une norme Ecma, l'[ECMA-427](https://ecma-international.org/publications-and-standards/standards/ecma-427/).

Un PURL se construit comme une URL :

```text
pkg:type/namespace/name@version?qualifiers#subpath
```

Seuls le type et le nom sont obligatoires. Quelques exemples :

```text
pkg:pypi/jinja2@3.1.4
pkg:npm/json@9.0.6
pkg:gem/json@2.7.2
pkg:maven/org.apache.logging.log4j/log4j-core@2.14.1
pkg:deb/debian/python3-jinja2@3.1.2-1?arch=all&distro=debian-12
```

Le type indique l'écosystème (`pypi`, `npm`, `maven`, `deb`…), ce qui lève l'ambiguïté entre les deux paquets `json`. L'espace de noms sert quand l'écosystème en a un, comme le groupe Maven. Les qualificateurs ajoutent du contexte, comme l'architecture ou la distribution : un PURL `deb` indique quel paquet Debian est installé, pas seulement quelle version amont, et c'est ce qui permet de tenir compte des correctifs rétroportés.

Le principal atout du PURL est qu'il se calcule au lieu de se chercher. Un outil comme Syft lit les données du gestionnaire de paquets et écrit directement le PURL, sans dictionnaire et sans deviner. C'est pourquoi la plupart des bases de vulnérabilités open source l'utilisent : [OSV](https://osv.dev/), GHSA côté GitHub, et les bulletins de nombreuses distributions Linux. Depuis la version 5.2 du format des fiches CVE, publiée en octobre 2025, un CNA peut aussi ajouter un PURL à une fiche CVE, même si cela reste facultatif.

Sa limite est le revers de la même médaille : un PURL décrit un paquet issu d'un gestionnaire de paquets. Pour un produit matériel, un firmware, ou une application commerciale téléchargée sur le site d'un éditeur, il n'y a pas de type naturel. Un type `generic` existe, mais un PURL `pkg:generic/` n'est corrélé par presque aucune base de vulnérabilités.

## Côte à côte

| | CPE | PURL |
| --- | --- | --- |
| Origine | MITRE, puis NIST | AboutCode (ScanCode) |
| Norme | NISTIR 7695 (2011) | ECMA-427 (2025) |
| Qui choisit le nom | celui qui crée le CPE, souvent NVD | le gestionnaire de paquets |
| Un outil peut-il le calculer | non, il doit le chercher ou le deviner | oui, à partir des données du paquet |
| Couvre | logiciels, systèmes d'exploitation, matériel | paquets issus d'un gestionnaire de paquets |
| Indique d'où vient le composant | non | oui, avec le type et les qualificateurs |
| Principales bases | NVD | OSV, GitHub, bulletins des distributions |

Les deux sont complémentaires plutôt que concurrents. Les deux formats de SBOM peuvent porter les deux identifiants pour un même composant : CycloneDX a un champ `cpe` et un champ `purl`, et SPDX des entrées `cpe23Type` et `purl` dans `externalRefs`.

## Comment les outils s'en servent

L'identifiant d'un composant décide des bases avec lesquelles un outil peut le corréler.

- **Dependency-Track** [corrèle](https://docs.dependencytrack.org/analysis-types/known-vulnerabilities/) les CPE avec NVD, et les PURL avec GHSA, OSV et Sonatype OSS Index. Un composant qui n'a ni l'un ni l'autre n'est tout simplement pas analysé.
- **Grype** corrèle les paquets de langages (Python, npm, Go…) par leur écosystème et leur nom, avec GHSA. La corrélation par CPE avec NVD est [désactivée par défaut](https://anchore.com/blog/say-goodbye-to-false-positives/) pour la plupart de ces écosystèmes, parce qu'elle produisait trop de faux positifs ; elle reste utilisée pour les binaires et les autres composants qui n'ont pas de meilleur identifiant.

La tendance est la même dans la plupart des outils : le PURL quand il est disponible, le CPE faute de mieux.

## En pratique

Je croise les deux identifiants tous les jours : dans les SBOM CycloneDX que je reçois, dans Dependency-Track, dans NVD, et dans d'autres bases comme OSV, qui rassemble aussi les bulletins de GitHub et de distributions comme Red Hat.

Le problème que je rencontre le plus souvent n'est pas un identifiant faux, mais un identifiant absent. Certains SBOM que je reçois ne donnent qu'un nom de composant et une version : pas d'éditeur, pas de PURL, pas de CPE. Pour les CPE, c'est un vrai problème, puisque l'éditeur fait partie de l'identifiant. Les PURL sont moins touchés, car en produire un demande au moins de connaître l'écosystème, ce qu'un outil qui lit le gestionnaire de paquets sait toujours.

Voici un exemple illustratif, pas un cas réel, de ce qui se passe alors. Un SBOM liste un composant `json`, version `9.0.6`, et rien d'autre. L'outil d'analyse a deux options :

- **Il devine.** Il génère des CPE avec n'importe quel éditeur, `cpe:2.3:a:*:json:9.0.6`, et remonte les vulnérabilités de tous les produits appelés `json` dans NVD, quels que soient leur éditeur ou leur langage. Ce sont des faux positifs, et chacun doit être qualifié à la main.
- **Il ne devine pas.** Il ne trouve rien, et le composant paraît sain. S'il est en réalité vulnérable, c'est un faux négatif, et personne ne le saura.

Avec `pkg:npm/json@9.0.6`, la question ne se pose pas : le composant est le paquet npm, et seuls ses bulletins s'appliquent. Selon l'outil et sa configuration, Dependency-Track, Trivy ou Grype tombent d'un côté ou de l'autre, mais dans les deux cas le résultat dépend d'un identifiant que le SBOM ne donnait pas.

## Ce qu'il faut demander

- **Un PURL pour chaque composant issu d'un gestionnaire de paquets.** Des outils comme Syft le produisent automatiquement : le demander coûte peu au fournisseur.
- **Un CPE pour ce que le PURL couvre mal :** matériel, firmwares, systèmes d'exploitation, logiciels commerciaux. Quand il en existe un dans le dictionnaire NVD, c'est le seul moyen de corréler ces composants avec NVD.
- **Les deux quand c'est possible.** Ils ne renvoient pas vers les mêmes bases, et l'un peut compenser l'absence de l'autre.
- **Vérifier la couverture à la réception.** La part des composants qui ont au moins un identifiant en dit plus sur l'utilité d'un SBOM que son format ou sa taille.

Les identifiants générés après coup, en devinant à partir d'un nom, sont à prendre avec précaution : c'est souvent d'eux que viennent les faux positifs.

## En bref

Un nom et une version ne suffisent pas pour retrouver les vulnérabilités d'un composant. Le CPE est l'identifiant de NVD : il couvre tout, y compris le matériel, mais ses noms doivent être cherchés plutôt que calculés, et depuis 2026 NVD ne l'attribue plus à toutes les CVE. Le PURL reprend le nom que le gestionnaire de paquets donne déjà : les outils peuvent le calculer de façon fiable, et les bases open source l'utilisent, mais il ne couvre pas les composants distribués hors des gestionnaires de paquets. Un SBOM utile en donne au moins un pour chaque composant, et les outils qui le lisent produiront beaucoup moins de faux positifs et de faux négatifs.
