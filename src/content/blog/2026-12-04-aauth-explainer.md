---
title: "Understanding AAuth, starting from OAuth"
description: "Why agent identity matters, how AAuth relates to OAuth, and a runnable lab for signed requests and permission checks."
pubDate: 2026-12-04
category: tech
tags: [agents, authentication, authorization, oauth, aauth, security]
draft: true
---

[AAuth](https://github.com/dickhardt/AAuth) is an evolving protocol for agent identity and authorization. It binds an agent's identity to a cryptographic key and uses signed requests to prove possession of that key. It also defines how agents obtain permission to act for someone.

I'm interested because agent identity becomes a practical problem as soon as I give an assistant access to my software. Imagine one agent preparing a blog draft and another handling publication. Both work for me, but they need different permissions. The blog needs to distinguish each caller, enforce its permissions, and let me withdraw access without disabling my other tools.

That gets harder when an assistant discovers another service during a task or delegates work to another agent. An account name alone doesn't describe those relationships. I need a way to connect the software making a request, the person it represents, and the permission the service will enforce. AAuth is one proposal for organizing those connections. OAuth already addresses parts of this problem, so I wanted to understand what AAuth changes by building something small enough to inspect.

## Run the demo

I built [aauth-lab](https://github.com/mager/aauth-lab) to understand what happens when an agent proves who it is before asking an API to do something. The demo runs locally with Node.js 22 or later. It needs no packages, API key, or language model.

```sh
git clone https://github.com/mager/aauth-lab.git
cd aauth-lab
npm run demo
```

The agent can preview a blog title. It cannot publish. The demo makes eight HTTP requests to a temporary local server, including requests with a copied token, changed content, and expired credentials. Each result is checked by an assertion:

```text
200  Valid preview: preview_created
401  Copied token, wrong private key: invalid_signature
401  Body changed after signing: invalid_signature
401  Path changed after signing: invalid_signature
401  Expired agent token: expired_jwt
401  Signature older than 60 seconds: invalid_signature
403  Identical request replayed: duplicate_request
403  Correctly signed publish request: policy_denied
```

One preview is stored in memory. Nothing reaches this blog. The signatures are real; the identities, provider trust, and publishing policy are local fixtures. This implements a small part of AAuth so the checks stay easy to inspect.

## Start with the OAuth flow we know

In a familiar OAuth flow, an application asks for limited access to a service. I approve the requested access, the application obtains an access token, and the service checks that token when the application calls its API. OAuth calls these participants the client, resource owner, authorization server, and resource server. [RFC 6749 describes those roles](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.1).

An agent can be that client. Calling AAuth “OAuth for agents” would obscure that existing capability. The distinction is how the protocol organizes agent identity and the relationship between the person granting access and the service enforcing it.

AAuth proposes a different arrangement for those questions: an identity for the agent, a signature on each request, and a separate server that represents the person the agent acts for. It is a new protocol, rather than an OAuth setting I can enable on an existing integration.

Its author deserves an introduction. Dick Hardt edited [OAuth 2.0's core specification](https://www.rfc-editor.org/rfc/rfc6749.html) and co-authored [its bearer-token specification](https://www.rfc-editor.org/rfc/rfc6750.html). He also [founded ActiveState](https://www.activestate.com/press-releases/activestate-expands-board-founder-steps-aside) and gave the [Identity 2.0 talk at OSCON in 2005](https://www.identity20.com/media/OSCON2005/). This proposal comes from someone who helped define the OAuth model many of us already use.

As of December 4, 2026, AAuth is being developed in an [OpenID Foundation working group](https://openid.net/wg/aauth/). It is still evolving. The lab pins [the repository revision I studied](https://github.com/dickhardt/AAuth/tree/e287b1e5d4616b61e5fcda1ac56b1be14f9d8d06), so its behavior has a specific reference point.

## What does the agent actually send?

Our agent has a private key and a public key. It keeps the private key and gives the public key to an **agent provider**, which issues an agent token. That token says, in effect, “this agent identifier belongs with this public key.” The provider signs that statement with its own private key.

The agent then signs its HTTP request with the agent's private key. These are two signatures with different jobs:

| Signature | What the resource can check |
| --- | --- |
| Provider's signature on the agent token | The trusted provider issued this identity-to-key binding |
| Agent's signature on the HTTP request | The holder of that private key signed these request components |

The token is a JWT, a format many OAuth users will recognize. JWT is a container; its presence does not make this an OAuth access token. In AAuth, the token's type and claims determine what it means. An agent token establishes agent identity. It does not prove that I approved publishing a post. [The protocol defines these token distinctions](https://dickhardt.github.io/AAuth/draft-hardt-oauth-aauth-protocol.html#agent-tokens).

Run this to inspect the actual token and request:

```sh
npm run demo -- --inspect
```

The decoded token includes these fields among its claims:

```json
{
  "iss": "https://provider.example",
  "sub": "aauth:editor@provider.example",
  "cnf": {
    "jwk": {
      "kty": "OKP",
      "crv": "Ed25519",
      "alg": "Ed25519",
      "x": "...agent public key..."
    }
  }
}
```

`iss` identifies the provider. `sub` identifies this agent. `cnf.jwk` contains the public key bound to the token. The complete token also carries its type, provider key ID, expiration, and other required fields; the snippet above is only the part needed to understand the binding.

The resource must have a reason to trust the provider. A valid signature from an arbitrary issuer does not establish that reason. The lab supplies the provider key directly. A real implementation uses verified metadata and published keys, then applies its own trust and access policies.

## What is protected by the request signature?

The preview request has a JSON body:

```json
{"title":"Understanding AAuth"}
```

AAuth carries the token in a `Signature-Key` header. `Signature-Input` lists the components being signed, and `Signature` contains the resulting signature. The inspection command prints all three and the exact text used as the signature input.

For this resource, that input covers the HTTP method, host and port, path, token-bearing header, body digest, and content type. It also includes the signature creation time. The format comes from [HTTP Message Signatures, RFC 9421](https://www.rfc-editor.org/rfc/rfc9421.html); the token-to-key connection is specified by the companion [HTTP Signature Keys draft](https://dickhardt.github.io/signature-key/draft-hardt-httpbis-signature-key.html).

A **digest** is a hash of the body bytes. The server computes it again from the body it received and compares it with the signed digest header. Changing the title breaks that comparison. Changing both the title and digest header still fails, because the attacker would also need a new request signature.

The list of signed components matters. Signing a request does not automatically protect every byte of HTTP. AAuth requires a core set of components; resources can require additional ones. This preview API requires the body digest and content type. It rejects query strings entirely, so there is no unsigned `?publish=true` parameter hiding outside the demonstration's checks. [The profile explains component coverage](https://dickhardt.github.io/AAuth/draft-hardt-oauth-aauth-protocol.html#covered-components).

This was also where the implementation needed care. Review found that decoding UTF-8 before checking the digest could discard a leading byte-order mark. URL parsing could normalize a changed path back to `/preview`. The lab now hashes the received body bytes before decoding and rejects paths that parsing would rewrite. Regression tests reproduce both cases over HTTP.

## Why does copying the token fail?

With a bearer token, possession is enough to use the credential. Our agent token is bound to a public key. Copying it does not supply the private key needed to sign the next request.

The second demo case uses the legitimate token but signs the request with a newly generated, unrelated key. The provider signature on the token is valid. The HTTP signature does not verify against the public key inside that token, so the request fails.

That is **proof of possession**: the caller must demonstrate control of the key associated with its credential. It does not protect against an attacker who steals the private key or controls the process allowed to sign requests. In a real agent system, I would keep signing inside the tool or transport layer, outside the model's prompt and generated code.

OAuth already has this capability. [DPoP, defined in RFC 9449](https://www.rfc-editor.org/rfc/rfc9449.html), binds OAuth tokens to a key and uses signed proofs when presenting them. [Mutual TLS](https://www.rfc-editor.org/rfc/rfc8705.html) provides another way to bind tokens. The comparison cannot be “OAuth has bearer tokens; AAuth has secure tokens.”

AAuth makes request signing and agent identity central to its design. Whether that arrangement is useful depends on the systems being connected and the infrastructure they already have.

## Why can a valid request still be denied?

Compare the two publish attempts. One takes a request signed for `/preview` and changes the path to `/publish`. Its signature fails, producing a 401 response.

The other signs `/publish` correctly. Authentication succeeds, but the resource's policy denies publishing and returns 403. The server knows which agent made the request; that agent still lacks permission for this action.

The local rule is deliberately small: one agent may make a `POST` to `/preview`. The model does not choose that rule. The server checks it before storing the preview. This is the same application boundary I wanted to test in [my JLINC experiment](/blog/2026-10-29-testing-jlinc-agent-trust/): a denied decision must stop the operation.

Identity, permission, and execution remain separate even when the credentials are cryptographic. A signed request can ask for something the resource should refuse.

## Where does my permission enter the picture?

The lab stops at agent identity. To explain acting on my behalf, AAuth introduces a **person server**: a service I choose to represent me, handle consent, and broker authorization for my agents. An **access server**, when one is needed, evaluates policy for the resource being accessed.

Consider adding actual publishing. A fuller flow could look like this:

1. My agent obtains a person token from my person server and presents it to the blog service. This identifies whom it acts for; it does not itself grant publishing permission.
2. The blog service returns a signed resource token describing the access being requested.
3. The agent takes that request to my person server. The person server evaluates consent and, when the blog has a separate access server, works with that server to obtain authorization.
4. The agent presents the resulting auth token and signs its request. The blog verifies the credential and enforces the authorized access.

That auth token is bound to the agent's key and the intended resource. The person server and resource policy can require further interaction instead of silently approving the request. This is a conceptual walkthrough of the [larger authorization flow](https://dickhardt.github.io/AAuth/draft-hardt-oauth-aauth-protocol.html#protocol-overview), not a flow implemented by the lab.

The current draft supports five access modes, from agent identity alone through resource-managed access, person identity, person-server authorization, and federation with a separate access server. They are choices for different needs. A small API does not have to deploy all the roles to recognize an agent.

AAuth also has **missions**: context about the task an agent is carrying out. “Prepare this article for review” could help explain an authorization request. It is not an executable permission rule. The service still needs concrete checks for actions such as previewing and publishing. A natural-language mission does not make prompt injection harmless.

## Does a signature prevent replay?

The seventh demo case sends the exact successful request again. Its signature is still valid. The request is still fresh. The resource rejects it because the lab remembers the signature of an already accepted request.

That cache is an additional policy. The draft's default signature window is 60 seconds; a timestamp limits how long a captured request remains usable, but does not prevent reuse inside that window. [Replay handling is a separate concern in the profile](https://dickhardt.github.io/AAuth/draft-hardt-oauth-aauth-protocol.html#freshness-and-replay).

Our cache exists in one process and disappears on restart. A newly signed equivalent request can also get through. For a real publishing operation, I would add durable idempotency: an operation ID and transactional state that prevent one intended publication from executing twice, including across retries and server instances.

Token expiration is another independent check. A fresh request signature cannot revive an expired token. A valid token cannot make an old request fresh. The demo exercises both failures.

## What would I use next?

I would keep an existing OAuth integration unless a specific requirement justified changing it. OAuth already has a substantial toolbox, including [dynamic client registration](https://www.rfc-editor.org/rfc/rfc7591.html) and [structured authorization requests](https://www.rfc-editor.org/rfc/rfc9396.html). AAuth is interesting to me because it brings agent identity, signed requests, and the person's consent service into one proposed architecture.

The [lab's README](https://github.com/mager/aauth-lab#exact-scope-and-shortcuts) lists its shortcuts: local HTTP, configured provider trust, a restricted signature parser, and no person-server flow. Its tests exercise these local checks; they do not establish interoperability or production readiness. Real deployment also means HTTPS, key custody and rotation, safe metadata discovery, revocation, and usable consent screens.

My next experiment would keep the same preview/publish boundary and replace the local fixtures with independently implemented services. I would approve previewing, deny publishing, change that permission, and check what happens to an already running agent. The [project's implementation list](https://github.com/dickhardt/AAuth#implementations) and [interoperability profile](https://github.com/dickhardt/AAuth/blob/e287b1e5d4616b61e5fcda1ac56b1be14f9d8d06/interop-demo-profile.md) provide places to start.

For now, the small lab gives me a way to inspect each decision: which key signed the request, what changed in transit, and why the resource allowed or denied it. Those are useful questions regardless of which authorization protocol I put behind the API.
