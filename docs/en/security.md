---
title: Security center
description: What Falcoin protects, how, and where you still have to trust us.
---

Falcoin helps you follow and declare your crypto. It was designed from the
first line around one rule: **even if our servers are hacked, your wealth
stays unreadable, because we never hold your keys.**

No system is unbreakable, and we won't claim otherwise. This page explains
what we protect, how, and where you still have to trust us.

## How Falcoin protects your data

- **Your data lives in your browser.** Your accounts, holdings and
  transactions are stored on your device first. Our servers only keep an
  encrypted copy, so you can use Falcoin on another device.
- **It is encrypted before it leaves.** Your browser encrypts everything with
  a key that never leaves it. We receive ciphertext that we cannot read.
- **We never hold your keys.** You unlock your data with a passkey, a security
  key, a passphrase or your recovery kit. None of them is sent to us in a form
  we could use.
- **Signing in and unlocking are two different steps.** Signing in proves who
  you are to our servers. Unlocking opens your data, in your browser only. A
  stolen mailbox or password gives access to your account, not to what it
  holds.
- **Computations happen on your device.** Valuations, tax calculations and the
  security score run in your browser, the only place where your data is
  readable.
- **The app's code is public.** Everything that runs in your browser is
  published on GitHub, in
  [falcoin-hq/falcoin-web](https://github.com/falcoin-hq/falcoin-web): anyone
  can read what it does with your data.

## What we know about you

- **How you sign in**: your email address, your Google account's email, or
  your wallet address.
- **Your plan**, and the size and dates of your encrypted data.
- **From your last sign-in**: your IP address, your browser's User-Agent (which
  tells your device type, operating system and browser) and the country your
  browser reports. We use them only for aggregate statistics, such as how many
  people use a phone, and "Erase my data" in your settings clears them.
- **No name, no phone number, no picture.** When you sign in with Google, it
  sends us your name and picture; we drop them before they are stored.

The architecture prevents us from linking this data to what you own: your
portfolio is encrypted with a key we never have.

## Choosing how to sign in

| Method | What it reveals | Our advice |
| --- | --- | --- |
| Google | Google learns that you use Falcoin. We receive your email. | The simplest. Fine for most people. |
| Email | We know your email address. | Use an email alias created just for Falcoin. |
| Wallet | No email at all. Your address, and its public content on the blockchain, are linked to your account. | The most private, with a wallet dedicated to Falcoin. |
| Passkey | Nothing beyond what your account already holds. | The most convenient: your device, password manager or security key signs you in. |

**Email aliases.** An alias is an address made for a single site by a relay
service, such as Apple's Hide My Email, Firefox Relay, Proton's SimpleLogin or
DuckDuckGo Email Protection. It forwards messages to your real mailbox, and you
can turn it off at any time. A list of the users of a crypto tool is a list of
phishing targets: an alias keeps your real address out of it.

**A dedicated wallet.** Everything on a blockchain is public. If you sign in
with your main wallet, your Falcoin account becomes linked to everything that
wallet holds and has ever done. Create an empty wallet used only to sign in to
Falcoin.

## Recommendations

- **Turn on a second factor** in your settings, with an authenticator app: a
  stolen password or passkey is then not enough to open your account.
- **To hide where you connect from**, use a VPN: it replaces your IP address
  and your country.
- **To hide what you connect with**, use a browser extension that changes your
  User-Agent.
- **Use Falcoin in a dedicated browser profile, without extensions.** A
  malicious extension can read anything a page displays.
- **Exchange API keys: read-only.** Never give trading or withdrawal rights.
  Falcoin checks this when you import an account.
- **Keep your recovery kit offline**, and set up one everyday unlock method,
  such as a passkey.
- **Prefer a generated passphrase** to one you choose.

## Trust points and limits

Being honest about limits is part of the promise.

- **Code delivery.** Our servers deliver the code that encrypts your data. A
  compromised build pipeline or dependency could deliver code that leaks it. We
  reduce this risk with a strict Content Security Policy, pinned dependencies
  and reviewed changes; we cannot remove it entirely, like any encrypted web
  application.
- **The exchange proxy.** To import an exchange account, your browser signs
  each request with your API secret, which never leaves it. The requests go
  through our proxy, which therefore sees the responses (balances and history)
  in transit, with your account ID. The proxy only relays read requests, and
  logs no content. Its code is public, but nobody outside can check that the
  proxy we run is built from it: this is where you have to trust us.
- **Metadata.** We see when and how much your encrypted data changes, which
  exchanges you use, and your IP addresses.
- **Your device.** Malware or a malicious extension can read what the page
  shows. That is outside our control.
- **Our providers.** Cloudflare and Supabase see traffic and metadata. A legal
  request to them would only yield ciphertext and metadata.

## Report a vulnerability

Write to [security@falcoin.app](mailto:security@falcoin.app). Please don't
disclose it publicly before we have had time to fix it.

See also the [privacy policy](../privacy/).
