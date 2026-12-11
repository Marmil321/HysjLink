import { BlockList, isIP } from 'node:net';

function getIpFamily(ip: string) {
  return isIP(ip) === 4 ? 'ipv4' : 'ipv6';
}

export function isSameIpAddress(expectedIp: string, actualIp: string): boolean {
  if (!isIP(expectedIp) || !isIP(actualIp)) {
    return false;
  }
  const expectedAddress = new BlockList();
  expectedAddress.addAddress(expectedIp, getIpFamily(expectedIp));
  return expectedAddress.check(actualIp, getIpFamily(actualIp));
}
