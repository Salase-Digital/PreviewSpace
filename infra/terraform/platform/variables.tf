variable "node_name" {
  type = string
}

variable "datastore" {
  type = string
}

variable "bridge" {
  type = string
}

variable "dns_servers" {
  type = list(string)
}

variable "gateway" {
  type = string
}

variable "ssh_public_key_path" {
  type = string
}

variable "proxmox_endpoint" {
  type = string
}

variable "runtime_ipv4" {
  type = string
}

variable "monitoring_ipv4" {
  type = string
}

variable "test_ipv4" {
  type = string
}

variable "ci_ipv4" {
  type = string
}
