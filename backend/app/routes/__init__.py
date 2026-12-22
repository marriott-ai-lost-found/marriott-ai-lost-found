from . import analytics, audit, auth_routes, claims, dashboard, found_catalog, found_items, matches, notifications, properties, public_routes, reports, returns, users

BLUEPRINTS = [
    auth_routes.bp,
    properties.bp,
    users.bp,
    reports.bp,
    found_items.bp,
    found_catalog.bp,
    public_routes.bp,
    matches.bp,
    claims.bp,
    returns.bp,
    notifications.bp,
    analytics.bp,
    audit.bp,
    dashboard.bp,
]
