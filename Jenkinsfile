pipeline {
    agent { label 'linux-python312' }

    options {
        skipDefaultCheckout()
        disableConcurrentBuilds()
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                sh 'git log -1 --oneline'
            }
        }

        stage('Test application') {
            steps {
                sh '''
                    python3.12 -m venv .venv
                    .venv/bin/python -m pip install -r app/requirements.txt -r tests/requirements.txt
                    .venv/bin/python -m pytest -q --junitxml=pytest-results.xml
                '''
            }
            post {
                always {
                    junit 'pytest-results.xml'
                }
            }
        }

        stage('Deploy console on test VM') {
            when {
                expression {
                    env.JOB_NAME == 'previewspace-main-check' &&
                        currentBuild.currentResult == 'SUCCESS'
                }
            }
            steps {
                sh '''
                    set -eu
                    test "$(hostname -s)" = ps-test01

                    target=/srv/previewspace-console-cd
                    source=monitoring/prometheus/consoles/index.html
                    url=http://127.0.0.1:19092/consoles/index.html

                    grep -Fq 'Back to Prometheus' "$source"
                    git log -1 --format='Deploying tested commit %H'

                    scratch=$(mktemp -d "$target/.deploy.XXXXXX")
                    trap 'rm -rf -- "$scratch"' EXIT

                    cp -p "$target/index.html" "$scratch/previous.html"
                    install -m 644 "$source" "$scratch/next.html"
                    mv -f -- "$scratch/next.html" "$target/index.html"

                    if curl -fsS --max-time 10 "$url" > "$scratch/response.html" &&
                        grep -Fq 'Back to Prometheus' "$scratch/response.html"; then
                        echo 'Deployment verified over HTTP'
                    else
                        mv -f -- "$scratch/previous.html" "$target/index.html"
                        echo 'Verification failed; previous file restored'
                        exit 1
                    fi
                '''
            }
        }
    }
    post {
        success {
            script {
                if (env.JOB_NAME == 'previewspace-main-check') {
                    def dashboardCommit = sh(
                        returnStdout: true,
                        script: 'git rev-parse HEAD'
                    ).trim()
                    def dashboardHash = sh(
                        returnStdout: true,
                        script: "sha256sum monitoring/grafana/dashboards/previewspace-servers.json | cut -d ' ' -f 1"
                    ).trim()

                    build job: 'previewspace-monitoring/dashboard-deploy-verify',
                        wait: false,
                        parameters: [
                            string(name: 'DASHBOARD_COMMIT', value: dashboardCommit),
                            string(name: 'DASHBOARD_SHA256', value: dashboardHash)
                        ]
                }
            }
        }
    }
}