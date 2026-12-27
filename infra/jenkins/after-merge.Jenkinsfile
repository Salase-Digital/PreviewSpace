// Runs after a tested main image has been published.
// COMMIT and IMAGE come from the publishing job. See infra/jenkins/README.md.
pipeline {
    agent { label 'linux-python312' }

    options {
        disableConcurrentBuilds()
    }

    parameters {
        string(name: 'COMMIT', description: 'Full commit SHA on main')
        string(name: 'IMAGE', description: 'ghcr.io/salase-digital/previewspace@sha256:...')
    }

    stages {
        stage('Find merged PR') {
            steps {
                sh 'printf "%s" "$IMAGE" | grep -Eqx "ghcr[.]io/salase-digital/previewspace@sha256:[0-9a-f]{64}"'
                sh 'python3.12 infra/jenkins/merged_pr.py "$COMMIT" > merged-pr.txt'
                script {
                    env.MERGED_PR = readFile('merged-pr.txt').trim()
                }
            }
        }

        stage('Promote main to /demo/') {
            steps {
                sh 'ssh previewspace-runtime "promote $COMMIT $IMAGE"'
            }
        }

        stage('Clean up PR preview') {
            when {
                expression { env.MERGED_PR ==~ /[1-9][0-9]{0,5}/ }
            }
            steps {
                sh 'ssh previewspace-runtime "remove $MERGED_PR"'
            }
        }
    }
}
