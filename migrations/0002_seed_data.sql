-- Seed teams (org structure)
INSERT INTO teams (id, name, parent_team_id) VALUES
    ('team-exec', 'Executive Team', NULL),
    ('team-eng', 'Engineering', 'team-exec'),
    ('team-platform', 'Platform', 'team-eng'),
    ('team-product', 'Product Engineering', 'team-eng'),
    ('team-infra', 'Infrastructure', 'team-platform'),
    ('team-security', 'Security', 'team-platform');

-- Seed people (mock users at different levels)
INSERT INTO people (id, name, email, role_level, manager_id, team_id) VALUES
    -- Exec
    ('user-ceo', 'Sarah Chen', 'sarah@company.com', 'Exec', NULL, 'team-exec'),

    -- VP
    ('user-vp-eng', 'Marcus Johnson', 'marcus@company.com', 'VP', 'user-ceo', 'team-eng'),

    -- Directors
    ('user-dir-platform', 'Emily Rodriguez', 'emily@company.com', 'Director', 'user-vp-eng', 'team-platform'),
    ('user-dir-product', 'David Kim', 'david@company.com', 'Director', 'user-vp-eng', 'team-product'),

    -- Managers
    ('user-mgr-infra', 'Alex Thompson', 'alex@company.com', 'Manager', 'user-dir-platform', 'team-infra'),
    ('user-mgr-security', 'Jordan Lee', 'jordan@company.com', 'Manager', 'user-dir-platform', 'team-security'),

    -- ICs
    ('user-ic-1', 'Chris Martinez', 'chris@company.com', 'IC', 'user-mgr-infra', 'team-infra'),
    ('user-ic-2', 'Pat Wilson', 'pat@company.com', 'IC', 'user-mgr-infra', 'team-infra'),
    ('user-ic-3', 'Sam Taylor', 'sam@company.com', 'IC', 'user-mgr-security', 'team-security'),
    ('user-ic-4', 'Morgan Brown', 'morgan@company.com', 'IC', 'user-mgr-security', 'team-security');

-- Seed some projects
INSERT INTO projects (id, name, description, team_id, status) VALUES
    ('proj-auth', 'Auth Service Rewrite', 'Modernizing the authentication service with OAuth2 and OIDC support', 'team-infra', 'active'),
    ('proj-k8s', 'Kubernetes Migration', 'Migrating legacy services to Kubernetes', 'team-infra', 'active'),
    ('proj-soc2', 'SOC2 Compliance', 'Achieving SOC2 Type II certification', 'team-security', 'active'),
    ('proj-vuln', 'Vulnerability Scanner', 'Building automated vulnerability scanning pipeline', 'team-security', 'active'),
    ('proj-api', 'API Gateway', 'New API gateway with rate limiting and analytics', 'team-platform', 'active');

-- Seed some status updates
INSERT INTO updates (id, project_id, author_id, accomplishments, blockers, next_steps, rag_status) VALUES
    ('update-1', 'proj-auth', 'user-ic-1',
     'Completed OAuth2 integration with Okta. All unit tests passing. Deployed to staging environment.',
     'Waiting on security review from Jordan''s team.',
     'Production deployment scheduled for next week pending security sign-off.',
     'yellow'),

    ('update-2', 'proj-k8s', 'user-ic-2',
     'Migrated 3 services to K8s this week: user-service, notification-service, and billing-service. All running stable in production.',
     NULL,
     'Starting migration of the legacy monolith next week. This is the big one.',
     'green'),

    ('update-3', 'proj-soc2', 'user-ic-3',
     'Finished documenting all access control policies. Completed employee security training rollout (98% completion).',
     'Two contractors still need to complete training. HR following up.',
     'External audit scheduled for end of month.',
     'green'),

    ('update-4', 'proj-vuln', 'user-ic-4',
     'Integrated Snyk into CI pipeline. Found and patched 12 critical vulnerabilities in dependencies.',
     'One critical CVE in a core library has no patch available yet. Monitoring closely.',
     'Working with vendor on timeline for patch. Implementing compensating controls.',
     'red'),

    ('update-5', 'proj-api', 'user-dir-platform',
     'API Gateway MVP complete. Rate limiting and basic analytics working. Load tested to 10k req/s.',
     NULL,
     'Rolling out to 10% of traffic next week. Full rollout by end of month.',
     'green');

-- Create default org-based rollups for managers+
INSERT INTO rollups (id, owner_id, name, rollup_type, is_default) VALUES
    ('rollup-ceo', 'user-ceo', 'All Engineering Updates', 'org', 1),
    ('rollup-vp-eng', 'user-vp-eng', 'My Org Updates', 'org', 1),
    ('rollup-dir-platform', 'user-dir-platform', 'Platform Team Updates', 'org', 1),
    ('rollup-dir-product', 'user-dir-product', 'Product Team Updates', 'org', 1),
    ('rollup-mgr-infra', 'user-mgr-infra', 'Infra Team Updates', 'org', 1),
    ('rollup-mgr-security', 'user-mgr-security', 'Security Team Updates', 'org', 1);

-- Add a custom rollup example
INSERT INTO rollups (id, owner_id, name, rollup_type, criteria_prompt, is_default) VALUES
    ('rollup-security-issues', 'user-ceo', 'Security Issues', 'custom', 'Any updates mentioning security vulnerabilities, CVEs, security incidents, compliance issues, or security risks', 0),
    ('rollup-shipping', 'user-vp-eng', 'Shipping This Week', 'custom', 'Updates about features, services, or changes being deployed or shipped to production this week', 0);
