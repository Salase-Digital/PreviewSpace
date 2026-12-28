pipeline {
    agent { label 'linux-python312' }

    options {
        disableConcurrentBuilds()
        timeout(time: 5, unit: 'MINUTES')
    }

    parameters {
        booleanParam(name: 'APPLY_CLEANUP', defaultValue: true, description: 'Remove previews for confirmed closed pull requests')
    }

    triggers {
        cron('H/5 * * * *')
    }

    stages {
        stage('Clean up closed previews') {
            steps {
                script {
                    env.CLEANUP_COMMAND = params.APPLY_CLEANUP ? 'cleanup-closed' : 'cleanup-closed-check'
                }
                withCredentials([sshUserPrivateKey(
                    credentialsId: 'previewspace-runtime-ssh',
                    keyFileVariable: 'RUNTIME_KEY',
                    usernameVariable: 'RUNTIME_USER'
                )]) {
                    sh '''
                        set +x
                        set -eu
                        test "$(hostname -s)" = ps-test01
                        ssh -n -T -o BatchMode=yes -o ConnectTimeout=5 \
                            -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
                            -o UserKnownHostsFile=/etc/previewspace/runtime-known-hosts \
                            -i "$RUNTIME_KEY" "$RUNTIME_USER@192.168.0.12" "$CLEANUP_COMMAND"
                        curl -fsS --max-time 10 https://previewspace-salase.duckdns.org/demo/health
                    '''
                }
            }
        }
    }
}
