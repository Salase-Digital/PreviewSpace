pipeline {
    agent { label 'linux-python312' }

    options {
        skipDefaultCheckout()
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
    }
}
