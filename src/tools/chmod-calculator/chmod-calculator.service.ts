import type { GroupPermissions, Permissions, Scope, SpecialPermissions } from './chmod-calculator.types';

export {
  computeChmodOctalRepresentation,
  computeChmodSymbolicRepresentation,
  computePermissionsFromChmodOctal,
  isValidChmodOctal,
};

const SCOPES: Scope[] = ['read', 'write', 'execute'];

function isValidChmodOctal(octal: string): boolean {
  return /^[0-7]{3,4}$/.test(octal.trim());
}

function computeChmodOctalRepresentation({
  permissions,
  flags,
}: {
  permissions: Permissions
  flags?: SpecialPermissions
}): string {
  const permissionValue: Record<Scope, number> = { read: 4, write: 2, execute: 1 };

  const getGroupPermissionValue = (permission: GroupPermissions) =>
    SCOPES.reduce((acc, scope) => acc + (permission[scope] ? permissionValue[scope] : 0), 0);

  const specialValue = flags
    ? (flags.setuid ? 4 : 0) + (flags.setgid ? 2 : 0) + (flags.sticky ? 1 : 0)
    : 0;

  const baseDigits = [
    getGroupPermissionValue(permissions.owner),
    getGroupPermissionValue(permissions.group),
    getGroupPermissionValue(permissions.public),
  ].join('');

  return specialValue > 0 ? `${specialValue}${baseDigits}` : baseDigits;
}

function computeChmodSymbolicRepresentation({
  permissions,
  flags,
}: {
  permissions: Permissions
  flags?: SpecialPermissions
}): string {
  const formatGroup = (permission: GroupPermissions, specialBit?: boolean, specialCharLower = 's', specialCharUpper = 'S') => {
    const r = permission.read ? 'r' : '-';
    const w = permission.write ? 'w' : '-';
    let x = permission.execute ? 'x' : '-';
    if (specialBit) {
      x = permission.execute ? specialCharLower : specialCharUpper;
    }
    return `${r}${w}${x}`;
  };

  return [
    formatGroup(permissions.owner, flags?.setuid, 's', 'S'),
    formatGroup(permissions.group, flags?.setgid, 's', 'S'),
    formatGroup(permissions.public, flags?.sticky, 't', 'T'),
  ].join('');
}

function digitToGroupPermissions(digit: number): GroupPermissions {
  return {
    read: Boolean(digit & 4),
    write: Boolean(digit & 2),
    execute: Boolean(digit & 1),
  };
}

function computePermissionsFromChmodOctal(octal: string): {
  permissions: Permissions
  flags: SpecialPermissions
} {
  const trimmed = octal.trim();
  if (!isValidChmodOctal(trimmed)) {
    throw new Error('Invalid octal permission');
  }

  const padded = trimmed.padStart(4, '0');
  const specialDigit = Number.parseInt(padded[0], 8);
  const ownerDigit = Number.parseInt(padded[1], 8);
  const groupDigit = Number.parseInt(padded[2], 8);
  const publicDigit = Number.parseInt(padded[3], 8);

  return {
    permissions: {
      owner: digitToGroupPermissions(ownerDigit),
      group: digitToGroupPermissions(groupDigit),
      public: digitToGroupPermissions(publicDigit),
    },
    flags: {
      setuid: Boolean(specialDigit & 4),
      setgid: Boolean(specialDigit & 2),
      sticky: Boolean(specialDigit & 1),
    },
  };
}
