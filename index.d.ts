/**
 * Convert JIRA markdown to Slack markdown
 *
 * @param jiraMD The JIRA markdown
 * @return The Slack markdown
 */
export function toSlack(jiraMD: string): string;

/**
 * Convert Slack markdown to JIRA markdown
 *
 * @param slackMD The Slack markdown
 * @return The JIRA markdown
 */
export function toJira(slackMD: string): string;