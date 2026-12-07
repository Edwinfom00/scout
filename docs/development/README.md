# Development documentation

Status: **Not initialized**.

Scout's stack is selected in [ADR 0001](../architecture/decisions/0001-validated-application-stack.md), and persistent-intelligence storage is selected in [ADR 0007](../architecture/decisions/0007-persistent-intelligence-and-context-compilation.md), but M0.1, M0.2, and M0.3 do not authorize initialization. Scout still has no dependencies, application code, or infrastructure. Development commands must be documented when an implementation milestone authorizes them.

When initialized, this document must provide exact commands for:

- prerequisites and local setup;
- installing dependencies with the selected package manager;
- running the application and any required local services;
- formatting, linting, type checking, and tests;
- generating and applying schema migrations, if applicable;
- building a production artifact;
- handling environment variables without exposing secrets.

Agents must run the documented checks relevant to their change and report anything they could not run.

