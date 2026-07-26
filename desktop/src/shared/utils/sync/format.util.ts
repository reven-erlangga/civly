export function formatGraphqlUrl(serverUrl: string): string {
    if (!serverUrl) return "";
    let url = serverUrl.trim();
    if (!/^https?:\/\//i.test(url)) {
        url = `http://${url}`;
    }
    const cleanUrl = url.replace(/\/+$/, "");
    if (!cleanUrl.endsWith("/graphql")) {
        return `${cleanUrl}/graphql`;
    }
    return cleanUrl;
}
