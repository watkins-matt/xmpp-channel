# Agent notes

## Built for anyone: no ties to one deployment

Assume this repository, its Git history and everything it ships are public (they are). Write
code, docs, tests and commit text that anyone can use on their own XMPP server and gateway.

- **Nothing from one installation.** No real domains, host or container names, private IP
  ranges, people's names, agent or bot names, chat addresses, accounts, ticket or incident
  numbers or secret-store paths from the environment you happen to be working in. Examples and
  test data use neutral values: `alice@example.org`, `bot@example.org`,
  `team@conference.example.org`, `192.0.2.10`.
- **Anything that differs between installations is configuration.** A `channels.xmpp` setting
  with a neutral default (usually empty or off), documented with neutral examples. That
  includes lists of trusted users, bots or rooms (`allowFrom`, `groupAllowFrom`,
  `omemo.bootstrapExclude`). Never a constant that only fits one site.
- **Integrations are optional, and standard where possible.** A secret provider, a log store
  or a monitoring system is one option among others, never assumed to be there.
- **A need from one installation becomes a general feature.** Design it so every operator can
  use it, and keep that person's own wiring out of this repository.
- **Deployment wiring lives outside.** Install steps for a particular site, its inventory, its
  secrets and its runbooks belong in that operator's own infrastructure repository.
- **History is published too.** Commit messages, branch names, pull request text and code
  comments say what the code does and why, never where the change came from: no ticket
  numbers, hosts, agent names or "found on ...". A task that arrives with that context gets a
  general fix, described in general terms.
- **Check your diff before committing.** Read it for names from the environment you're working
  in. If you find one in existing code, replace it with configuration or a neutral example
  rather than copying it.

## Testing

The plugin runs on the gateway's own OpenClaw SDK (`openclaw` is an optional peer dependency),
so tests and the build run where OpenClaw is installed: `npm run test:host -- <ssh-destination>`
or, on such a machine, the steps in CONTRIBUTING.md § Testing.
