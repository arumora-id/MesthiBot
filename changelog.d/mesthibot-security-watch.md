### Security

- A daily Security watch workflow scans `bun.lock` with OSV-Scanner and opens an issue for each finding with a CVSS score of 7 or more. It also opens an issue when OpenBot publishes a security fix, so that MesthiBot can port it.
