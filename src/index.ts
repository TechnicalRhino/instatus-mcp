#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// Environment configuration
const INSTATUS_API_KEY = process.env.INSTATUS_API_KEY || "";

if (!INSTATUS_API_KEY) {
    console.error("Warning: INSTATUS_API_KEY environment variable is not set");
}

// Instatus API client
class InstatusClient {
    private baseUrl = "https://api.instatus.com";
    private apiKey: string;

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    private async request(
        method: string,
        endpoint: string,
        body?: unknown
    ): Promise<unknown> {
        const url = `${this.baseUrl}${endpoint}`;
        const headers: Record<string, string> = {
            Authorization: `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
        };

        const response = await fetch(url, {
            method,
            headers,
            body: body ? JSON.stringify(body) : undefined,
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(
                `Instatus API error (${response.status}): ${errorText}`
            );
        }

        return response.json();
    }

    // User Profile
    async getUserProfile() {
        return this.request("GET", "/v1/user");
    }

    // Status Pages
    async listStatusPages(page = 1, perPage = 50) {
        return this.request("GET", `/v2/pages?page=${page}&per_page=${perPage}`);
    }

    async createStatusPage(data: {
        email: string;
        name: string;
        subdomain: string;
        components?: string[];
        logoUrl?: string;
        faviconUrl?: string;
        websiteUrl?: string;
        language?: string;
        brandColor?: string;
    }) {
        return this.request("POST", "/v1/pages", data);
    }

    async updateStatusPage(pageId: string, data: Record<string, unknown>) {
        return this.request("PUT", `/v2/${pageId}`, data);
    }

    async deleteStatusPage(pageId: string) {
        return this.request("DELETE", `/v2/${pageId}`);
    }

    // Components
    async listComponents(pageId: string, page = 1, perPage = 50) {
        return this.request("GET", `/v2/${pageId}/components?page=${page}&per_page=${perPage}`);
    }

    async getComponent(pageId: string, componentId: string) {
        return this.request("GET", `/v2/${pageId}/components/${componentId}`);
    }

    async createComponent(pageId: string, data: {
        name: string;
        description?: string;
        status?: string;
        order?: number;
        showUptime?: boolean;
        grouped?: boolean;
    }) {
        return this.request("POST", `/v1/${pageId}/components`, data);
    }

    async updateComponent(pageId: string, componentId: string, data: Record<string, unknown>) {
        return this.request("PUT", `/v2/${pageId}/components/${componentId}`, data);
    }

    async deleteComponent(pageId: string, componentId: string) {
        return this.request("DELETE", `/v1/${pageId}/components/${componentId}`);
    }

    // Incidents
    async listIncidents(pageId: string, page = 1, perPage = 50, status?: string) {
        let url = `/v1/${pageId}/incidents?page=${page}&per_page=${perPage}`;
        if (status) url += `&status=${status}`;
        return this.request("GET", url);
    }

    async getIncident(pageId: string, incidentId: string) {
        return this.request("GET", `/v1/${pageId}/incidents/${incidentId}`);
    }

    async createIncident(pageId: string, data: {
        name: string;
        message: string;
        components?: string[];
        started?: string;
        status?: string;
        notify?: boolean;
        statuses?: Array<{ id: string; status: string }>;
    }) {
        return this.request("POST", `/v1/${pageId}/incidents`, data);
    }

    async createIncidentFromTemplate(pageId: string, templateId: string) {
        return this.request("POST", `/v1/${pageId}/incidents/${templateId}`);
    }

    async updateIncident(pageId: string, incidentId: string, data: Record<string, unknown>) {
        return this.request("PUT", `/v1/${pageId}/incidents/${incidentId}`, data);
    }

    async deleteIncident(pageId: string, incidentId: string) {
        return this.request("DELETE", `/v1/${pageId}/incidents/${incidentId}`);
    }

    // Maintenances
    async listMaintenances(pageId: string, page = 1, perPage = 50) {
        return this.request("GET", `/v2/${pageId}/maintenances?page=${page}&per_page=${perPage}`);
    }

    async getMaintenance(pageId: string, maintenanceId: string) {
        return this.request("GET", `/v1/${pageId}/maintenances/${maintenanceId}`);
    }

    async createMaintenance(pageId: string, data: {
        name: string;
        message: string;
        components?: string[];
        start: string;
        end?: string;
        status?: string;
        notify?: boolean;
        duration?: number;
    }) {
        return this.request("POST", `/v1/${pageId}/maintenances`, data);
    }

    async updateMaintenance(pageId: string, maintenanceId: string, data: Record<string, unknown>) {
        return this.request("PUT", `/v1/${pageId}/maintenances/${maintenanceId}`, data);
    }

    async deleteMaintenance(pageId: string, maintenanceId: string) {
        return this.request("DELETE", `/v1/${pageId}/maintenances/${maintenanceId}`);
    }

    // Subscribers
    async listSubscribers(pageId: string, page = 1, perPage = 50, search?: string) {
        let url = `/v2/${pageId}/subscribers?page=${page}&per_page=${perPage}`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        return this.request("GET", url);
    }

    async addSubscriber(pageId: string, data: {
        email: string;
        all: boolean;
        autoConfirm?: boolean;
        components?: string[];
    }) {
        return this.request("POST", `/v1/${pageId}/subscribers`, data);
    }

    async removeSubscriber(pageId: string, subscriberId: string) {
        return this.request("DELETE", `/v1/${pageId}/subscribers/${subscriberId}`);
    }

    // Metrics
    async listMetrics(pageId: string, page = 1, perPage = 50) {
        return this.request("GET", `/v1/${pageId}/metrics?page=${page}&per_page=${perPage}`);
    }

    async getMetric(pageId: string, metricId: string) {
        return this.request("GET", `/v1/${pageId}/metrics/${metricId}`);
    }

    async createMetric(pageId: string, data: {
        subdomain: string;
        name: string;
        suffix: string;
    }) {
        return this.request("POST", `/v1/${pageId}/metrics`, data);
    }

    async updateMetric(pageId: string, metricId: string, data: { name?: string; suffix?: string }) {
        return this.request("PUT", `/v1/${pageId}/metrics/${metricId}`, data);
    }

    async deleteMetric(pageId: string, metricId: string) {
        return this.request("DELETE", `/v1/${pageId}/metrics/${metricId}`);
    }

    async addMetricDatapoint(pageId: string, metricId: string, data: { timestamp: number; value: number }) {
        return this.request("POST", `/v1/${pageId}/metrics/${metricId}`, data);
    }

    async addMetricDatapoints(pageId: string, metricId: string, data: Array<{ timestamp: number; value: number }>) {
        return this.request("POST", `/v1/${pageId}/metrics/${metricId}/data`, { data });
    }

    async deleteMetricDatapoints(pageId: string, metricId: string) {
        return this.request("DELETE", `/v1/${pageId}/metrics/${metricId}/data`);
    }

    // Teammates
    async listTeammates(pageId: string, page = 1, perPage = 50) {
        return this.request("GET", `/v1/${pageId}/team?page=${page}&per_page=${perPage}`);
    }

    async addTeammate(pageId: string, email: string) {
        return this.request("POST", `/v1/${pageId}/team`, { email });
    }

    async removeTeammate(pageId: string, memberId: string) {
        return this.request("DELETE", `/v1/${pageId}/team/${memberId}`);
    }
}

const client = new InstatusClient(INSTATUS_API_KEY);

// Create MCP server
const server = new McpServer({
    name: "instatus-mcp",
    version: "1.0.0",
});

// Helper to format response
function formatResponse(result: unknown) {
    return {
        content: [
            {
                type: "text" as const,
                text: JSON.stringify(result, null, 2),
            },
        ],
    };
}

function formatError(error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    return {
        content: [
            {
                type: "text" as const,
                text: `Error: ${errorMessage}`,
            },
        ],
        isError: true,
    };
}

// ==================== User Profile ====================

server.tool(
    "instatus_get_user_profile",
    "Get the authenticated user's profile information",
    {},
    async () => {
        try {
            const result = await client.getUserProfile();
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

// ==================== Status Pages ====================

server.tool(
    "instatus_list_status_pages",
    "List all status pages",
    {
        page: z.number().optional().describe("Page number (default: 1)"),
        per_page: z.number().optional().describe("Results per page (default: 50, max: 100)"),
    },
    async ({ page, per_page }) => {
        try {
            const result = await client.listStatusPages(page, per_page);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_create_status_page",
    "Create a new status page",
    {
        email: z.string().describe("Email address for the status page"),
        name: z.string().describe("Name of the status page"),
        subdomain: z.string().describe("Subdomain for the status page (e.g., 'mycompany' for mycompany.instatus.com)"),
        components: z.array(z.string()).optional().describe("Array of initial component names"),
        logoUrl: z.string().optional().describe("URL for the logo image"),
        websiteUrl: z.string().optional().describe("Company website URL"),
        language: z.string().optional().describe("Language code (e.g., 'en')"),
        brandColor: z.string().optional().describe("Brand color hex code"),
    },
    async ({ email, name, subdomain, components, logoUrl, websiteUrl, language, brandColor }) => {
        try {
            const result = await client.createStatusPage({
                email,
                name,
                subdomain,
                components,
                logoUrl,
                websiteUrl,
                language,
                brandColor,
            });
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_update_status_page",
    "Update an existing status page",
    {
        page_id: z.string().describe("The ID of the status page to update"),
        name: z.string().optional().describe("New name for the status page"),
        logoUrl: z.string().optional().describe("URL for the logo image"),
        websiteUrl: z.string().optional().describe("Company website URL"),
        language: z.string().optional().describe("Language code"),
        brandColor: z.string().optional().describe("Brand color hex code"),
    },
    async ({ page_id, ...data }) => {
        try {
            const result = await client.updateStatusPage(page_id, data);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_delete_status_page",
    "Delete a status page",
    {
        page_id: z.string().describe("The ID of the status page to delete"),
    },
    async ({ page_id }) => {
        try {
            const result = await client.deleteStatusPage(page_id);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

// ==================== Components ====================

server.tool(
    "instatus_list_components",
    "List all components for a status page",
    {
        page_id: z.string().describe("The ID of the status page"),
        page: z.number().optional().describe("Page number (default: 1)"),
        per_page: z.number().optional().describe("Results per page (default: 50, max: 100)"),
    },
    async ({ page_id, page, per_page }) => {
        try {
            const result = await client.listComponents(page_id, page, per_page);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_get_component",
    "Get a specific component",
    {
        page_id: z.string().describe("The ID of the status page"),
        component_id: z.string().describe("The ID of the component"),
    },
    async ({ page_id, component_id }) => {
        try {
            const result = await client.getComponent(page_id, component_id);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_create_component",
    "Create a new component",
    {
        page_id: z.string().describe("The ID of the status page"),
        name: z.string().describe("Name of the component"),
        description: z.string().optional().describe("Description of the component"),
        status: z.enum(["OPERATIONAL", "UNDERMAINTENANCE", "DEGRADEDPERFORMANCE", "PARTIALOUTAGE", "MAJOROUTAGE"]).optional().describe("Current status"),
        order: z.number().optional().describe("Display order"),
        showUptime: z.boolean().optional().describe("Whether to show uptime statistics"),
        grouped: z.boolean().optional().describe("Whether this is a group"),
    },
    async ({ page_id, name, description, status, order, showUptime, grouped }) => {
        try {
            const result = await client.createComponent(page_id, {
                name,
                description,
                status,
                order,
                showUptime,
                grouped,
            });
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_update_component",
    "Update an existing component",
    {
        page_id: z.string().describe("The ID of the status page"),
        component_id: z.string().describe("The ID of the component to update"),
        name: z.string().optional().describe("New name for the component"),
        description: z.string().optional().describe("New description"),
        status: z.enum(["OPERATIONAL", "UNDERMAINTENANCE", "DEGRADEDPERFORMANCE", "PARTIALOUTAGE", "MAJOROUTAGE"]).optional().describe("New status"),
        order: z.number().optional().describe("New display order"),
        showUptime: z.boolean().optional().describe("Whether to show uptime statistics"),
    },
    async ({ page_id, component_id, ...data }) => {
        try {
            const result = await client.updateComponent(page_id, component_id, data);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_delete_component",
    "Delete a component",
    {
        page_id: z.string().describe("The ID of the status page"),
        component_id: z.string().describe("The ID of the component to delete"),
    },
    async ({ page_id, component_id }) => {
        try {
            const result = await client.deleteComponent(page_id, component_id);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

// ==================== Incidents ====================

server.tool(
    "instatus_list_incidents",
    "List all incidents for a status page",
    {
        page_id: z.string().describe("The ID of the status page"),
        page: z.number().optional().describe("Page number (default: 1)"),
        per_page: z.number().optional().describe("Results per page (default: 50, max: 100)"),
        status: z.string().optional().describe("Filter by status (comma-separated)"),
    },
    async ({ page_id, page, per_page, status }) => {
        try {
            const result = await client.listIncidents(page_id, page, per_page, status);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_get_incident",
    "Get a specific incident",
    {
        page_id: z.string().describe("The ID of the status page"),
        incident_id: z.string().describe("The ID of the incident"),
    },
    async ({ page_id, incident_id }) => {
        try {
            const result = await client.getIncident(page_id, incident_id);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_create_incident",
    "Create a new incident",
    {
        page_id: z.string().describe("The ID of the status page"),
        name: z.string().describe("Title of the incident"),
        message: z.string().describe("Description/message for the incident"),
        components: z.array(z.string()).optional().describe("Array of component IDs affected"),
        started: z.string().optional().describe("Start timestamp (ISO format)"),
        status: z.enum(["INVESTIGATING", "IDENTIFIED", "MONITORING", "RESOLVED"]).optional().describe("Incident status"),
        notify: z.boolean().optional().describe("Whether to notify subscribers"),
    },
    async ({ page_id, name, message, components, started, status, notify }) => {
        try {
            const result = await client.createIncident(page_id, {
                name,
                message,
                components,
                started,
                status,
                notify,
            });
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_create_incident_from_template",
    "Create an incident from a template",
    {
        page_id: z.string().describe("The ID of the status page"),
        template_id: z.string().describe("The ID of the incident template"),
    },
    async ({ page_id, template_id }) => {
        try {
            const result = await client.createIncidentFromTemplate(page_id, template_id);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_update_incident",
    "Update an existing incident",
    {
        page_id: z.string().describe("The ID of the status page"),
        incident_id: z.string().describe("The ID of the incident to update"),
        name: z.string().optional().describe("New title"),
        message: z.string().optional().describe("New message/update"),
        status: z.enum(["INVESTIGATING", "IDENTIFIED", "MONITORING", "RESOLVED"]).optional().describe("New status"),
        notify: z.boolean().optional().describe("Whether to notify subscribers"),
    },
    async ({ page_id, incident_id, ...data }) => {
        try {
            const result = await client.updateIncident(page_id, incident_id, data);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_delete_incident",
    "Delete an incident",
    {
        page_id: z.string().describe("The ID of the status page"),
        incident_id: z.string().describe("The ID of the incident to delete"),
    },
    async ({ page_id, incident_id }) => {
        try {
            const result = await client.deleteIncident(page_id, incident_id);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

// ==================== Maintenances ====================

server.tool(
    "instatus_list_maintenances",
    "List all scheduled maintenances for a status page",
    {
        page_id: z.string().describe("The ID of the status page"),
        page: z.number().optional().describe("Page number (default: 1)"),
        per_page: z.number().optional().describe("Results per page (default: 50, max: 100)"),
    },
    async ({ page_id, page, per_page }) => {
        try {
            const result = await client.listMaintenances(page_id, page, per_page);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_get_maintenance",
    "Get a specific maintenance",
    {
        page_id: z.string().describe("The ID of the status page"),
        maintenance_id: z.string().describe("The ID of the maintenance"),
    },
    async ({ page_id, maintenance_id }) => {
        try {
            const result = await client.getMaintenance(page_id, maintenance_id);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_create_maintenance",
    "Create a scheduled maintenance",
    {
        page_id: z.string().describe("The ID of the status page"),
        name: z.string().describe("Title of the maintenance"),
        message: z.string().describe("Description/message for the maintenance"),
        components: z.array(z.string()).optional().describe("Array of component IDs affected"),
        start: z.string().describe("Start timestamp (ISO format)"),
        end: z.string().optional().describe("End timestamp (ISO format)"),
        status: z.enum(["NOTSTARTEDYET", "INPROGRESS", "COMPLETED"]).optional().describe("Maintenance status"),
        notify: z.boolean().optional().describe("Whether to notify subscribers"),
        duration: z.number().optional().describe("Duration in minutes"),
    },
    async ({ page_id, name, message, components, start, end, status, notify, duration }) => {
        try {
            const result = await client.createMaintenance(page_id, {
                name,
                message,
                components,
                start,
                end,
                status,
                notify,
                duration,
            });
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_update_maintenance",
    "Update a scheduled maintenance",
    {
        page_id: z.string().describe("The ID of the status page"),
        maintenance_id: z.string().describe("The ID of the maintenance to update"),
        name: z.string().optional().describe("New title"),
        message: z.string().optional().describe("New message"),
        start: z.string().optional().describe("New start timestamp"),
        end: z.string().optional().describe("New end timestamp"),
        status: z.enum(["NOTSTARTEDYET", "INPROGRESS", "COMPLETED"]).optional().describe("New status"),
        notify: z.boolean().optional().describe("Whether to notify subscribers"),
    },
    async ({ page_id, maintenance_id, ...data }) => {
        try {
            const result = await client.updateMaintenance(page_id, maintenance_id, data);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_delete_maintenance",
    "Delete a scheduled maintenance",
    {
        page_id: z.string().describe("The ID of the status page"),
        maintenance_id: z.string().describe("The ID of the maintenance to delete"),
    },
    async ({ page_id, maintenance_id }) => {
        try {
            const result = await client.deleteMaintenance(page_id, maintenance_id);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

// ==================== Subscribers ====================

server.tool(
    "instatus_list_subscribers",
    "List all subscribers for a status page",
    {
        page_id: z.string().describe("The ID of the status page"),
        page: z.number().optional().describe("Page number (default: 1)"),
        per_page: z.number().optional().describe("Results per page (default: 50, max: 100)"),
        search: z.string().optional().describe("Search by email or phone number"),
    },
    async ({ page_id, page, per_page, search }) => {
        try {
            const result = await client.listSubscribers(page_id, page, per_page, search);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_add_subscriber",
    "Add a new subscriber",
    {
        page_id: z.string().describe("The ID of the status page"),
        email: z.string().describe("Email address of the subscriber"),
        all: z.boolean().describe("Subscribe to all components (true) or specific ones (false)"),
        autoConfirm: z.boolean().optional().describe("Skip confirmation email (paid feature)"),
        components: z.array(z.string()).optional().describe("Array of component IDs to subscribe to (if all is false)"),
    },
    async ({ page_id, email, all, autoConfirm, components }) => {
        try {
            const result = await client.addSubscriber(page_id, {
                email,
                all,
                autoConfirm,
                components,
            });
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_remove_subscriber",
    "Remove a subscriber",
    {
        page_id: z.string().describe("The ID of the status page"),
        subscriber_id: z.string().describe("The ID of the subscriber to remove"),
    },
    async ({ page_id, subscriber_id }) => {
        try {
            const result = await client.removeSubscriber(page_id, subscriber_id);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

// ==================== Metrics ====================

server.tool(
    "instatus_list_metrics",
    "List all metrics for a status page",
    {
        page_id: z.string().describe("The ID of the status page"),
        page: z.number().optional().describe("Page number (default: 1)"),
        per_page: z.number().optional().describe("Results per page (default: 50, max: 100)"),
    },
    async ({ page_id, page, per_page }) => {
        try {
            const result = await client.listMetrics(page_id, page, per_page);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_get_metric",
    "Get a specific metric with its data",
    {
        page_id: z.string().describe("The ID of the status page"),
        metric_id: z.string().describe("The ID of the metric"),
    },
    async ({ page_id, metric_id }) => {
        try {
            const result = await client.getMetric(page_id, metric_id);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_create_metric",
    "Create a new metric",
    {
        page_id: z.string().describe("The ID of the status page"),
        subdomain: z.string().describe("Subdomain of the status page"),
        name: z.string().describe("Name of the metric"),
        suffix: z.string().describe("Suffix for the metric value (e.g., 'ms', '%')"),
    },
    async ({ page_id, subdomain, name, suffix }) => {
        try {
            const result = await client.createMetric(page_id, { subdomain, name, suffix });
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_update_metric",
    "Update a metric",
    {
        page_id: z.string().describe("The ID of the status page"),
        metric_id: z.string().describe("The ID of the metric to update"),
        name: z.string().optional().describe("New name for the metric"),
        suffix: z.string().optional().describe("New suffix for the metric value"),
    },
    async ({ page_id, metric_id, name, suffix }) => {
        try {
            const result = await client.updateMetric(page_id, metric_id, { name, suffix });
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_delete_metric",
    "Delete a metric",
    {
        page_id: z.string().describe("The ID of the status page"),
        metric_id: z.string().describe("The ID of the metric to delete"),
    },
    async ({ page_id, metric_id }) => {
        try {
            const result = await client.deleteMetric(page_id, metric_id);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_add_metric_datapoint",
    "Add a single datapoint to a metric",
    {
        page_id: z.string().describe("The ID of the status page"),
        metric_id: z.string().describe("The ID of the metric"),
        timestamp: z.number().describe("Unix timestamp for the datapoint"),
        value: z.number().describe("Value for the datapoint"),
    },
    async ({ page_id, metric_id, timestamp, value }) => {
        try {
            const result = await client.addMetricDatapoint(page_id, metric_id, { timestamp, value });
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_add_metric_datapoints",
    "Add multiple datapoints to a metric",
    {
        page_id: z.string().describe("The ID of the status page"),
        metric_id: z.string().describe("The ID of the metric"),
        data: z.array(z.object({
            timestamp: z.number().describe("Unix timestamp"),
            value: z.number().describe("Value"),
        })).describe("Array of datapoints to add"),
    },
    async ({ page_id, metric_id, data }) => {
        try {
            const result = await client.addMetricDatapoints(page_id, metric_id, data);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_delete_metric_datapoints",
    "Delete all datapoints from a metric",
    {
        page_id: z.string().describe("The ID of the status page"),
        metric_id: z.string().describe("The ID of the metric"),
    },
    async ({ page_id, metric_id }) => {
        try {
            const result = await client.deleteMetricDatapoints(page_id, metric_id);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

// ==================== Teammates ====================

server.tool(
    "instatus_list_teammates",
    "List all team members for a status page",
    {
        page_id: z.string().describe("The ID of the status page"),
        page: z.number().optional().describe("Page number (default: 1)"),
        per_page: z.number().optional().describe("Results per page (default: 50, max: 100)"),
    },
    async ({ page_id, page, per_page }) => {
        try {
            const result = await client.listTeammates(page_id, page, per_page);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_add_teammate",
    "Add a team member to a status page",
    {
        page_id: z.string().describe("The ID of the status page"),
        email: z.string().describe("Email address of the team member to add"),
    },
    async ({ page_id, email }) => {
        try {
            const result = await client.addTeammate(page_id, email);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

server.tool(
    "instatus_remove_teammate",
    "Remove a team member from a status page",
    {
        page_id: z.string().describe("The ID of the status page"),
        member_id: z.string().describe("The ID of the team member to remove"),
    },
    async ({ page_id, member_id }) => {
        try {
            const result = await client.removeTeammate(page_id, member_id);
            return formatResponse(result);
        } catch (error) {
            return formatError(error);
        }
    }
);

// Start server
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Instatus MCP server running on stdio");
}

main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
});
