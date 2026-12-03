---
title: "CycloneDX and SPDX: two formats for the same SBOM"
description: "An SBOM is written in a standard format, almost always CycloneDX or SPDX. Where each one comes from, the same SBOM in both, what differs, what the regulations expect, and what gets lost in conversion."
date: 2026-12-03
order: 1
---

An [SBOM](/en/blog/sbom/) is only useful if tools can read it: the tool that generates it, the platform that stores it, the scanner that matches it against vulnerability databases, and the customer or authority who receives it. For that, it has to be written in a standard format. Two of them cover almost all real use: CycloneDX and SPDX.

They describe the same thing, but they do not come from the same place and are not organized the same way. This article explains where each one comes from, shows the same SBOM in both, and covers what differs, what the regulations expect, and what gets lost when converting from one to the other.

## Two formats, two origins

**SPDX** (Software Package Data Exchange) was started in 2010 by the Linux Foundation, to exchange license information about open-source packages. Its first use was license compliance: knowing which licenses a product is made of, and what obligations they bring. Version 2.2.1 became an international standard, [ISO/IEC 5962:2021](https://www.iso.org/standard/81870.html). Version 3.0, released in 2024, is a deep redesign of the format.

**CycloneDX** was created in 2017 within OWASP, for security use cases: identifying components to find their vulnerabilities. It comes from the same ecosystem as [Dependency-Track](https://dependencytrack.org/), the OWASP platform that analyzes SBOMs. It is standardized by Ecma International as [ECMA-424](https://ecma-international.org/publications-and-standards/standards/ecma-424/), whose second edition corresponds to [version 1.7](https://cyclonedx.org/news/cyclonedx-v1.7-released), released in October 2025.

Over the years, each format has covered more of the other's ground: SPDX added security fields, and CycloneDX handles licenses. Both can be written in JSON, which is the most common choice today, and in other serializations such as XML.

## The same SBOM in both formats

The [SBOM article](/en/blog/sbom/#a-small-example) showed a short CycloneDX SBOM for a made-up web application, `example-app` 1.4.0, which depends on Flask, which itself depends on Jinja2. Here is the same SBOM in SPDX 2.3, the version most tools still produce:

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

The information is the same, organized differently:

| | CycloneDX | SPDX 2.3 |
| --- | --- | --- |
| Product described | `metadata.component` | a package, linked to the document by `DESCRIBES` |
| Components | `components` | `packages` |
| Internal identifier | `bom-ref` | `SPDXID` |
| PURL | `purl` field | `externalRefs` entry |
| Version | `version` | `versionInfo` |
| Dependencies | `dependencies` (`ref`, `dependsOn`) | `relationships` (`DEPENDS_ON` and others) |
| Author and date | `metadata.authors`, `metadata.timestamp` | `creationInfo` |

SPDX also asks for a few fields that come from its origins: the license of the document itself (`dataLicense`), a unique namespace for the document, and a download location for each package, which can be `NOASSERTION` when it is unknown.

## What differs

**Scope.** CycloneDX describes more than software. Its component types include `firmware` and `device`, and the format also covers services, cryptographic assets (CBOM), machine-learning models, and vulnerability information: a CycloneDX document can carry [VEX](https://cyclonedx.org/capabilities/vex/) statements saying whether a product is affected by a vulnerability. SPDX goes further on licenses and files: license expressions, copyright texts, file-level information. Its license identifiers, the [SPDX License List](https://spdx.org/licenses/), are so widely used that CycloneDX uses them too.

**Relationships.** CycloneDX has one dependency graph: each component lists the components it depends on. SPDX has typed relationships: `DEPENDS_ON`, but also `CONTAINS`, `DEV_DEPENDENCY_OF`, `GENERATED_FROM` and many others. It is more expressive, but two tools do not always use the same types for the same situation, which makes the documents harder to compare.

**Versions.** CycloneDX has evolved by adding fields from version to version, with the same overall structure. SPDX 3.0 is a different model: everything is an element, organized in profiles (core, software, security, licensing, AI…), and the JSON serialization is JSON-LD. An SPDX 2.3 document and an SPDX 3.0 document are not read by the same code, and tools are still moving from one to the other. Before sending an SBOM, it is worth checking which version the recipient can read, not only which format.

## What the regulations expect

No regulation chooses between the two:

- In 2021, the NTIA [minimum elements](https://www.ntia.gov/report/2021/minimum-elements-software-bill-materials-sbom) named three acceptable formats: SPDX, CycloneDX and SWID tags. SWID tags, designed to identify installed software, are rarely used for SBOMs.
- The [Cyber Resilience Act](/en/blog/cyber-resilience-act/) asks for an SBOM "in a commonly used and machine-readable format", without naming one. The Commission can specify the format later through an implementing act.
- In Germany, the BSI's [TR-03183-2](https://www.bsi.bund.de/EN/Themen/Unternehmen-und-Organisationen/Standards-und-Zertifizierung/Technische-Richtlinien/TR-nach-Thema-sortiert/tr03183/TR-03183_node.html) is more precise: in its version 2.1.0, it accepts CycloneDX from version 1.6 or SPDX from version 3.0.1, in JSON or XML.

The last point matters in practice: an SPDX 2.3 SBOM, which is what many tools produce today, does not meet the BSI's minimum version, while a CycloneDX 1.6 SBOM does.

## Converting between formats

Since both formats exist, conversion is often needed: a customer wants SPDX, a platform only reads CycloneDX. Tools such as [cyclonedx-cli](https://github.com/CycloneDX/cyclonedx-cli) or the OpenSSF's [protobom](https://github.com/protobom/protobom) convert from one to the other. The cyclonedx-cli documentation warns that information can be lost, and it is easy to see why:

- what has no equivalent in the target format disappears: VEX statements, services or hardware components when converting to SPDX, some relationship types or file-level information when converting to CycloneDX;
- SPDX's typed relationships have to be mapped to a single dependency graph, or the other way around, and the mapping is not always obvious;
- fields that look the same do not always mean the same thing, such as the supplier, the author or the license.

Converting to a simpler format, such as a spreadsheet, loses even more. And converting in the other direction does not bring back what was lost: a tool can turn a CSV into a valid CycloneDX document, but it cannot invent the identifiers or the dependencies that were not in the CSV.

## In practice

I work mainly with CycloneDX. When the new compliance requirements came, it was the easiest choice: it is produced by the common tools, read natively by Dependency-Track, and meant for the security use cases that a PSIRT has.

The SBOMs I receive from suppliers are not always in that format, and not always in their original form:

- **CycloneDX, but modified.** Many of them have gone through a platform such as Dependency-Track before reaching me. Such a platform does not return the original file: it generates a new SBOM from its own data, as the test below shows.
- **CSV.** Especially for hardware and firmware products, some suppliers still send their component list as a spreadsheet.

To see it on a concrete case, I uploaded a small test SBOM to Dependency-Track 5.2.1, one of its latest releases, and exported it again. The test SBOM was the example from this article in CycloneDX 1.6, with Werkzeug and Requests added and as many fields filled in as possible. The components came out intact: supplier, version, hash, license, PURL, CPE, external references and the dependency graph. What changed is everything that identifies the document itself:

| | Original SBOM | After the export |
| --- | --- | --- |
| `specVersion` | 1.6 | 1.5 |
| `serialNumber` | set at build time | new on every export |
| `metadata.timestamp` | build date | export date |
| `metadata.tools` | the tool that generated it | Dependency-Track |
| `lifecycles`, `properties` | build phase, build ID, commit | removed |
| `bom-ref` | product name and PURLs | new UUIDs on every export |

For whoever receives such a file, this has three consequences:

- **The provenance is lost.** Nothing says which build the SBOM describes, when it was generated, or with which tool.
- **The version goes down.** A CycloneDX 1.6 SBOM comes out in 1.5, below the BSI minimum mentioned above.
- **References no longer match.** A VEX document that points to components of the original SBOM by their `bom-ref`, or by a BOM-Link built from the `serialNumber`, finds nothing in the export. Two exports of the same project cannot even be matched with each other.

This is not a bug. Dependency-Track is an analysis platform: it stores components in its own model and builds a new document when asked. But an SBOM exported from such a platform is no longer the supplier's SBOM, so it is worth asking for the file as it was generated, and keeping it next to the platform.

I have converted in both directions, and the losses are real. From CycloneDX to CSV, what goes first is what matters most for vulnerability management: component identifiers such as PURLs and CPEs, the dependencies between components, and most of the metadata. From CSV to CycloneDX, the format is easy to produce, but the missing information is hard to find again: a component name and a version are often not enough to know exactly which component it is, and identifying it correctly can take more time than the conversion itself.

## Which one to choose

In most cases, the choice is made by others: by the tools already in place, by what customers ask for, and by guidelines such as the BSI's TR-03183. A few points can still help:

- **For vulnerability management**, CycloneDX is often the simplest: it is widely supported by security tools, and it can carry VEX information in the same format.
- **For license compliance**, SPDX remains the reference, and its license identifiers are used everywhere.
- **Choose a version, not only a format**: CycloneDX 1.6 or SPDX 3.0.1 to meet the BSI's minimum, and check what the recipient can read.
- **Accept both** when receiving SBOMs from suppliers, and convert as little as possible.

The format matters less than the content. A CycloneDX or SPDX SBOM without identifiers or dependencies is valid, but it will not tell a PSIRT whether a product is affected.

## In short

CycloneDX and SPDX describe the same thing: the components of a product, their identifiers and their relationships. SPDX comes from license compliance and is an ISO standard; CycloneDX comes from security and is an Ecma standard. Regulations accept both, but with minimum versions. Converting from one to the other, and especially to and from simpler formats like CSV, loses information that is hard to recover, so the best SBOM is still the one produced at the source, in a format the recipient can read.
