import React from 'react';
import { FieldGlobalHeader } from '../field/FieldGlobalHeader';

export interface TechnicianGlobalHeaderProps {
  testID?: string;
}

/**
 * Shared sticky header for the SP Solar Solutions Technician portal.
 */
export const TechnicianGlobalHeader: React.FC<TechnicianGlobalHeaderProps> = ({
  testID = 'technician-global-header',
}) => (
  <FieldGlobalHeader
    testID={testID}
    portalLabel="Technician Field Portal"
    homeRoute="/(technician)"
    accessibilityLabel="SP Solar Technician Home"
  />
);
