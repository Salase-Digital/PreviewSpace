terraform {
  required_version = "= 1.17.3"

  required_providers {
    proxmox = {
      source  = "bpg/proxmox"
      version = "= 0.125.1"
    }
  }
}

provider "proxmox" {
  endpoint = var.proxmox_endpoint
  insecure = false
}

resource "proxmox_virtual_environment_vm" "vpn" {
  name      = "ps-vpn01"
  node_name = var.node_name
  vm_id     = 100
  started   = true

  clone {
    vm_id        = 9000
    full         = true
    datastore_id = var.datastore
  }

  cpu {
    cores = 1
    type  = "x86-64-v2-AES"
  }

  memory {
    dedicated = 1024
  }

  agent {
    enabled = true
  }

  network_device {
    bridge = var.bridge
    model  = "virtio"
  }

  initialization {
    datastore_id = var.datastore
    dns {
      servers = var.dns_servers
    }

    ip_config {
      ipv4 {
        address = var.vpn_ipv4
        gateway = var.gateway
      }
    }

    user_account {
      username = "ubuntu"
      keys = [
        trimspace(file(pathexpand(var.ssh_public_key_path)))
      ]
    }
  }

  lifecycle {
    prevent_destroy = true
  }
}

output "vpn_ipv4_addresses" {
  value = proxmox_virtual_environment_vm.vpn.ipv4_addresses
}
