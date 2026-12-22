resource "proxmox_virtual_environment_vm" "monitoring" {
  name      = "ps-monitor01"
  node_name = var.node_name
  vm_id     = 102
  started   = true
  on_boot   = true

  clone {
    vm_id        = 9000
    full         = true
    datastore_id = var.datastore
  }

  cpu {
    cores = 2
    type  = "x86-64-v2-AES"
  }

  memory {
    dedicated = 2048
  }

  disk {
    datastore_id = var.datastore
    interface    = "scsi0"
    size         = 30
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
        address = var.monitoring_ipv4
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
}
