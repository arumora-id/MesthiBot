### Fixed

- The TURN relay again lets a connection reach public IPv4 addresses. Since the security review of November 18, it refused all IPv4 peers with "403 Forbidden IP", so a connection that needed the relay had fewer routes. Private and reserved addresses stay refused.
