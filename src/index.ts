import { Netmask } from 'netmask'
import ip_regex from 'ip-regex'
import { isIP } from '@chainsafe/is-ip'
import ipaddr, { IPv4 } from 'ipaddr.js'
const { isValid: is_valid, parse } = ipaddr

const PRIVATE_IP_RANGES = [
  '0.0.0.0/8',
  '10.0.0.0/8',
  '100.64.0.0/10',
  '127.0.0.0/8',
  '169.254.0.0/16',
  '172.16.0.0/12',
  '192.0.0.0/24',
  '192.0.0.0/29',
  '192.0.0.8/32',
  '192.0.0.9/32',
  '192.0.0.10/32',
  '192.0.0.170/32',
  '192.0.0.171/32',
  '192.0.2.0/24',
  '192.31.196.0/24',
  '192.52.193.0/24',
  '192.88.99.0/24',
  '192.168.0.0/16',
  '192.175.48.0/24',
  '198.18.0.0/15',
  '198.51.100.0/24',
  '203.0.113.0/24',
  '240.0.0.0/4',
  '255.255.255.255/32'
]

const NETMASK_RANGES = PRIVATE_IP_RANGES.map(ip_range => new Netmask(ip_range))

// NAT64 well-known prefix (RFC 6052). Matched on the parsed address so the
// hex-tail form (64:ff9b::7f00:1) is treated like the dotted form
// (64:ff9b::127.0.0.1). URL parsers rewrite the dotted form to the hex one.
const NAT64_PREFIX = parse('64:ff9b::')

function ipv4_check (ip_addr: string) {
  for (let r of NETMASK_RANGES) {
    if (r.contains(ip_addr)) return true
  }

  return false
}

function is_nat64 (ip_addr: string) {
  if (!is_valid(ip_addr)) return false
  const parsed = parse(ip_addr)
  return parsed.kind() === 'ipv6' && parsed.match(NAT64_PREFIX, 96)
}

function ipv6_check (ip_addr: string) {
  return is_nat64(ip_addr) ||
    /^::$/.test(ip_addr) ||
    /^::1$/.test(ip_addr) ||
    /^::f{4}:([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})$/.test(ip_addr) ||
    /^::f{4}:0.([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})$/.test(ip_addr) ||
    /^64:ff9b::([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})$/.test(ip_addr) ||
    /^100::([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4})$/.test(ip_addr) ||
    /^2001::([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4})$/.test(ip_addr) ||
    /^2001:2[0-9a-fA-F]:([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4})$/.test(ip_addr) ||
    /^2001:db8:([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4})$/.test(ip_addr) ||
    /^2002:([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4}):?([0-9a-fA-F]{0,4})$/.test(ip_addr) ||
    /^f[c-d]([0-9a-fA-F]{2,2}):/i.test(ip_addr) ||
    /^fe[8-9a-bA-B][0-9a-fA-F]:/i.test(ip_addr) ||
    /^ff([0-9a-fA-F]{2,2}):/i.test(ip_addr)
}

export default (ip: string): boolean | undefined => {
  if (is_valid(ip)) {
    const parsed = parse(ip)

    if (parsed.kind() === 'ipv4') return ipv4_check((parsed as IPv4).toNormalizedString())
    else if (parsed.kind() === 'ipv6') return ipv6_check(ip)
  } else if (isIP(ip) && ip_regex.v6().test(ip)) return ipv6_check(ip)

  return undefined
}
