"use client";

import type { ReactElement } from "react";
import { McpSettingsSection } from "../components/ops_dashboard/mcp_settings_section";
import { useOperatorAccess } from "../hooks/use_operator_access";
import { useGoodStockStore } from "../lib/ws_store";

export function McpPage(): ReactElement {
  const mcpConfig = useGoodStockStore((state) => state.mcpConfig);
  const freshMcpToken = useGoodStockStore((state) => state.freshMcpToken);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const saveMcpConfig = useGoodStockStore((state) => state.saveMcpConfig);
  const rotateMcpToken = useGoodStockStore((state) => state.rotateMcpToken);
  const revokeMcpToken = useGoodStockStore((state) => state.revokeMcpToken);
  const clearFreshMcpToken = useGoodStockStore((state) => state.clearFreshMcpToken);

  const { can, isPaused } = useOperatorAccess();
  const canManageMcp = can("mcp:manage");

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">MCP</h1>
      </div>

      <McpSettingsSection
        mcpConfig={mcpConfig}
        freshToken={freshMcpToken}
        canManage={canManageMcp}
        isPaused={isPaused}
        pendingAction={pendingAction}
        onSaveConfig={saveMcpConfig}
        onRotateToken={rotateMcpToken}
        onRevokeToken={revokeMcpToken}
        onClearFreshToken={clearFreshMcpToken}
      />
    </div>
  );
}
