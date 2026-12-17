// AutoSenseLK CI pipeline: lint, test, build and audit all three apps. No deploy.
// Each stage runs in a throwaway container; the Jenkins controller has only a Docker CLI.
pipeline {
    agent { label 'docker' }

    options {
        timeout(time: 30, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '20'))
        disableConcurrentBuilds(abortPrevious: true)
        timestamps()
    }

    stages {
        stage('Secret scan') {
            agent {
                docker {
                    image 'zricethezav/gitleaks:latest'
                    args '--entrypoint='
                    reuseNode true
                }
            }
            steps {
                sh 'gitleaks detect --source . --no-banner --redact --verbose'
            }
        }

        stage('Build & Test') {
            parallel {
                stage('Backend') {
                    environment {
                        MONGODB_URL     = 'mongodb://mongo:27017'
                        MONGODB_DB_NAME = 'vehicle_market_test'
                        REDIS_URL       = 'redis://redis:6379/1'
                        ENVIRONMENT     = 'test'
                        DEBUG           = 'True'
                        API_KEY         = 'test-api-key'
                        JWT_SECRET      = 'test-secret'
                    }
                    steps {
                        script {
                            // Per-build network so Mongo/Redis sidecars are reachable by name and never clash between builds
                            def net = "ci-${env.BUILD_TAG}".replaceAll(/[^A-Za-z0-9_.-]/, '-')
                            sh "docker network create ${net}"
                            try {
                                docker.image('mongo:6-jammy').withRun("--network ${net} --network-alias mongo") {
                                    docker.image('redis:7-alpine').withRun("--network ${net} --network-alias redis") {
                                        docker.image('python:3.12-slim').inside("--network ${net} -e HOME=/tmp") {
                                            dir('vehicle-market-backend') {
                                                sh '''
                                                    python -m venv .venv
                                                    . .venv/bin/activate
                                                    pip install -q --upgrade pip
                                                    pip install -q -r requirements.txt pytest pytest-asyncio pytest-dotenv mongomock anyio ruff pip-audit
                                                    # syntax errors and undefined names only; widen the rule set once the code is cleaned up
                                                    ruff check --select E9,F63,F7,F82 app tests
                                                    pytest tests/ -v --junitxml=test-results.xml
                                                    pip-audit --skip-editable --cache-dir /tmp/pip-audit-cache
                                                '''
                                            }
                                        }
                                    }
                                }
                            } finally {
                                sh "docker network rm ${net} || true"
                            }
                        }
                    }
                    post {
                        always {
                            junit allowEmptyResults: true, testResults: 'vehicle-market-backend/test-results.xml'
                        }
                    }
                }

                stage('Frontend') {
                    agent {
                        docker {
                            image 'node:20-alpine'
                            args '-e HOME=/tmp'
                            reuseNode true
                        }
                    }
                    steps {
                        dir('vehicle-market-frontend/AutoSenseLK') {
                            sh 'npm ci && npm run lint && npm run build && npm audit --omit=dev --audit-level=high'
                        }
                    }
                    post {
                        success {
                            archiveArtifacts artifacts: 'vehicle-market-frontend/AutoSenseLK/dist/**', fingerprint: true
                        }
                    }
                }

                stage('Admin dashboard') {
                    agent {
                        docker {
                            image 'node:20-alpine'
                            args '-e HOME=/tmp'
                            reuseNode true
                        }
                    }
                    steps {
                        dir('vehicle-market-admindash') {
                            sh 'npm ci && npm run lint && npm run build && npm audit --omit=dev --audit-level=high'
                        }
                    }
                    post {
                        success {
                            archiveArtifacts artifacts: 'vehicle-market-admindash/dist/**', fingerprint: true
                        }
                    }
                }
            }
        }
    }

    post {
        always {
            cleanWs()
        }
    }
}
