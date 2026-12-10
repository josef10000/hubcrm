import { Ellipsis, type LucideIcon } from 'lucide-react';
import { useId } from 'react';
import { Button as MenuButton } from 'react-aria-components/Button';
import { Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components/Menu';
import { Button } from '@shared/design-system';

type Action = { label: string; icon: LucideIcon; onAction: () => void };

interface WalletActionBarProps {
  label: string;
  disabled: boolean;
  primary?: Action;
  options: Array<Action & { danger?: boolean }>;
}

export function WalletActionBar({ label, disabled, primary, options }: WalletActionBarProps) {
  const menuLabel = useId();
  return (
    <div className="personal-wallet-actions" role="group" aria-label={label}>
      {primary && <Button type="button" size="sm" variant="secondary"
        className="wallet-action-primary" disabled={disabled} onClick={primary.onAction}>
        <primary.icon size={15} aria-hidden="true" />
        {primary.label}
      </Button>}
      <MenuTrigger>
        <MenuButton className="wallet-action-trigger" aria-label="Mais opções" isDisabled={disabled}>
          <Ellipsis size={19} aria-hidden="true" />
        </MenuButton>
        <Popover data-hub-popup="true" className="wallet-action-popover" placement="bottom end" offset={6} containerPadding={12} data-dock-suppress="true">
          <span id={menuLabel} className="sr-only">{label}</span>
          <Menu className="wallet-action-menu" aria-labelledby={menuLabel}>
            {options.map(({ label: itemLabel, icon: Icon, danger, onAction }) => (
              <MenuItem key={itemLabel} id={itemLabel} textValue={itemLabel} onAction={onAction}
                className="wallet-action-item" data-danger={danger || undefined}>
                <Icon size={15} aria-hidden="true" />
                <span>{itemLabel}</span>
              </MenuItem>
            ))}
          </Menu>
        </Popover>
      </MenuTrigger>
    </div>
  );
}
