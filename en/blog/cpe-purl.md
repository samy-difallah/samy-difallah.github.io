---
title: "CPE and PURL: two ways to name a component"
description: "A vulnerability scanner can only find a component's vulnerabilities if the component is named the way the databases name it. What CPE and PURL are, how they are built, which databases use them, and what happens when an SBOM has neither."
date: 2026-12-07
order: 1
---

An [SBOM](/en/blog/sbom/) lists the components of a product. To know whether the product is affected by a vulnerability, each of these components then has to be found in [vulnerability databases](/en/blog/vulnerability-databases/). A name and a version are rarely enough for that: the same name can refer to several different components, and the same component can have different names depending on where it is looked up.

This is what identifiers are for. Two of them are used almost everywhere: CPE, which comes from the NVD, and PURL, which comes from package managers. This article explains how each one is built, which databases use them, how tools rely on them, and what happens when an SBOM has neither.

## Why a name is not enough

Take Jinja2, the template engine from the example in the [SBOM article](/en/blog/sbom/#a-small-example). Depending on where it is looked up, it does not have the same name:

- on PyPI, the Python package index, the package is called `jinja2`;
- in the NVD, the product is called `jinja`, and its vendor is `palletsprojects`, the organization that maintains it, whose name appears nowhere in the package;
- in Debian, the package is called `python3-jinja2`, and its version carries a Debian suffix.

The opposite also happens: two unrelated components can have the same name. A package called `json` exists both on npm, for JavaScript, and on RubyGems, for Ruby. They have nothing in common except their name, and a vulnerability in one says nothing about the other.

A scanner that only has `jinja2` and `3.1.4` has to guess. An identifier removes the guesswork, provided it follows the same convention as the database it is matched against.

## CPE: the NVD's naming scheme

CPE (Common Platform Enumeration) was created at MITRE, then taken over by NIST. Its current version, 2.3, was published in 2011 in [NISTIR 7695](https://csrc.nist.gov/publications/detail/nistir/7695/final). A CPE is a string of eleven fields after the `cpe:2.3` prefix:

```text
cpe:2.3:a:palletsprojects:jinja:3.1.4:*:*:*:*:*:*:*
        │ │               │     │
        │ │               │     └── version
        │ │               └── product
        │ └── vendor
        └── part: a (application), o (operating system) or h (hardware)
```

The remaining fields (update, edition, language, target software, target hardware…) are rarely used, and `*` means "any value".

CPEs are what the NVD uses to say which products a CVE affects. Each CVE record that the NVD has analyzed contains a configuration: one or more CPEs, with version ranges. For [CVE-2024-22195](https://nvd.nist.gov/vuln/detail/CVE-2024-22195), a cross-site scripting flaw in Jinja's `xmlattr` filter, it is the product `palletsprojects:jinja`, in versions before 3.1.3. A scanner that knows a component's CPE can then compare its version to these ranges. The NVD also maintains the [CPE dictionary](https://nvd.nist.gov/products/cpe), the official list of known CPEs.

CPE has two strengths. It covers everything, including operating systems and hardware: a router, a PLC firmware or a commercial application can have a CPE, even if they are not distributed through any package manager. And it is the identifier of the NVD, which remains the reference database for many tools.

It also has clear limits:

- **The names are not predictable.** The vendor and product are chosen when the CPE is created, and they do not always match the names a developer or a tool sees. Nothing in `jinja2` 3.1.4 from PyPI says that its CPE is `palletsprojects:jinja`. Tools that generate CPEs from a package name have to guess, and they often get it wrong.
- **It depends on someone assigning it.** A CPE is only useful if the database has added it to its vulnerability records. Since April 2026, the NVD no longer [enriches](https://www.nist.gov/news-events/news/2026/04/nist-updates-nvd-operations-address-record-cve-growth) all CVEs: it prioritizes those in CISA's KEV catalog, those affecting software used by the US federal government, and critical software. The others are added to the NVD, but without CPEs, unless the CNA that published the CVE provided them.
- **It does not say where the component comes from.** The same CPE covers the upstream project and every distribution that repackages it, which does not take backported fixes into account.

## PURL: the package manager's address

PURL (Package URL) was created in 2017 by Philippe Ombredanne, for [ScanCode](https://github.com/aboutcode-org/scancode-toolkit), a tool that identifies the packages and licenses in source code. The idea is simple: instead of inventing a name, reuse the one the package already has in its package manager. Since December 2025, its syntax is an Ecma standard, [ECMA-427](https://ecma-international.org/publications-and-standards/standards/ecma-427/).

A PURL is built like a URL:

```text
pkg:type/namespace/name@version?qualifiers#subpath
```

Only the type and the name are required. A few examples:

```text
pkg:pypi/jinja2@3.1.4
pkg:npm/json@9.0.6
pkg:gem/json@2.7.2
pkg:maven/org.apache.logging.log4j/log4j-core@2.14.1
pkg:deb/debian/python3-jinja2@3.1.2-1?arch=all&distro=debian-12
```

The type gives the ecosystem (`pypi`, `npm`, `maven`, `deb`…), which removes the ambiguity between the two `json` packages. The namespace is used when the ecosystem has one, such as the Maven group. The qualifiers add context, such as the architecture or the distribution: a `deb` PURL says which Debian package is installed, not only which upstream version, which is what makes it possible to take backported fixes into account.

The main strength of PURL is that it can be computed rather than looked up. A tool such as Syft reads the package manager's data and writes the PURL directly, without a dictionary and without guessing. That is why most open-source vulnerability databases use it: [OSV](https://osv.dev/), the GitHub Advisory Database, and the advisories of many Linux distributions. Since version 5.2 of the CVE record format, released in October 2025, a CNA can also add a PURL to a CVE record, though it remains optional.

Its limit is the other side of the same coin: a PURL describes a package from a package manager. For a hardware product, a firmware, or a commercial application downloaded from a vendor's website, there is no natural type. A `generic` type exists, but a `pkg:generic/` PURL is matched by almost no vulnerability database.

## Side by side

| | CPE | PURL |
| --- | --- | --- |
| Origin | MITRE, then NIST | AboutCode (ScanCode) |
| Standard | NISTIR 7695 (2011) | ECMA-427 (2025) |
| Who chooses the name | whoever creates the CPE, often the NVD | the package manager |
| Can a tool compute it | no, it has to look it up or guess | yes, from the package data |
| Covers | software, operating systems, hardware | packages from a package manager |
| Says where the component comes from | no | yes, with the type and qualifiers |
| Main databases | NVD | OSV, GitHub, distribution advisories |

The two are complementary rather than competing. Both SBOM formats can carry both identifiers for the same component: CycloneDX has a `cpe` field and a `purl` field, and SPDX has `cpe23Type` and `purl` entries in `externalRefs`.

## How tools use them

The identifier a component has decides which databases a tool can match it against.

- **Dependency-Track** [matches](https://docs.dependencytrack.org/analysis-types/known-vulnerabilities/) CPEs against the NVD, and PURLs against GitHub advisories, OSV and Sonatype OSS Index. A component with neither is simply not analyzed.
- **Grype** matches language packages (Python, npm, Go…) by their ecosystem and name, against GitHub advisories. CPE matching against the NVD is [disabled by default](https://anchore.com/blog/say-goodbye-to-false-positives/) for most of these ecosystems, because it produced too many false positives; it is still used for binaries and other components that have no better identifier.

The trend is the same in most tools: PURL when it is available, CPE when there is nothing better.

## In practice

I come across both identifiers every day: in the CycloneDX SBOMs I receive, in Dependency-Track, in the NVD, and in other databases such as OSV, which also gathers advisories from GitHub and from distributions such as Red Hat.

The problem I see most often is not a wrong identifier, but a missing one. Some SBOMs I receive only give a component name and a version: no vendor, no PURL, no CPE. For CPEs, it is a real issue, because the vendor is part of the identifier. PURLs are less affected, since producing one requires at least knowing the ecosystem, which a tool that reads the package manager always knows.

Here is an illustrative example, not a real case, of what then happens. An SBOM lists a component as `json`, version `9.0.6`, and nothing else. The analyzer has two options:

- **It guesses.** It generates CPEs with any vendor, `cpe:2.3:a:*:json:9.0.6`, and reports the vulnerabilities of every product called `json` in the NVD, whatever their vendor or language. These are false positives, and each one has to be qualified by hand.
- **It does not guess.** It finds nothing, and the component looks clean. If it is actually affected, this is a false negative, and nobody will know.

With `pkg:npm/json@9.0.6`, the question does not arise: the component is the npm package, and only its advisories apply. Depending on the tool and its settings, Dependency-Track, Trivy or Grype end up on one side or the other, but in both cases the result depends on an identifier that the SBOM did not give.

## What to ask for

- **A PURL for every component that comes from a package manager.** Tools such as Syft produce it automatically, so asking for it costs the supplier little.
- **A CPE for what PURL does not cover well:** hardware, firmware, operating systems, commercial software. When one exists in the NVD dictionary, it is the only way to match these components against the NVD.
- **Both when possible.** They do not point to the same databases, and one can make up for the other.
- **Check the coverage on reception.** The share of components that have at least one identifier says more about an SBOM's usefulness than its format or its size.

Identifiers generated after the fact, by guessing from a name, should be treated with caution: they are often where the false positives come from.

## In short

A name and a version are not enough to find a component's vulnerabilities. CPE is the NVD's identifier: it covers everything, including hardware, but its names have to be looked up rather than computed, and since 2026 the NVD no longer assigns them to all CVEs. PURL reuses the package manager's own name: tools can compute it reliably, and the open-source databases use it, but it does not cover components that are not distributed through a package manager. A useful SBOM gives at least one of them for each component, and the tools that read it will produce far fewer false positives and false negatives.
