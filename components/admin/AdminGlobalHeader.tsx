import React from 'react';
import { OperationalGlobalHeader } from '../common/OperationalGlobalHeader';

export interface AdminGlobalHeaderProps {
  testID?: string;
}

/**
 * Shared sticky enterprise header for the SP Solar Solutions Admin panel.
 */
export const AdminGlobalHeader: React.FC<AdminGlobalHeaderProps> = ({
  testID = 'admin-global-header',
}) => (
  <OperationalGlobalHeader
    testID={testID}
    portalLabel="Admin Operations Portal"
    roleBadge="ADMIN"
    homeRoute="/(admin)"
    accessibilityLabel="SP Solar Admin Dashboard"
  />
);
