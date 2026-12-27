// Local trial only: one user with a fixed token and one job that fakes a rollout.
import hudson.model.*
import hudson.security.*
import hudson.tasks.Shell
import jenkins.model.Jenkins
import jenkins.security.ApiTokenProperty

def jenkins = Jenkins.get()
def realm = new HudsonPrivateSecurityRealm(false)
jenkins.securityRealm = realm
def user = realm.createAccount("preview-trigger", UUID.randomUUID().toString())
def strategy = new FullControlOnceLoggedInAuthorizationStrategy()
strategy.allowAnonymousRead = false
jenkins.authorizationStrategy = strategy
def token = System.getenv("TRIAL_TOKEN")
user.getProperty(ApiTokenProperty).tokenStore.addFixedNewToken("trial", token, java.time.LocalDate.now().plusDays(2))
user.save()
jenkins.numExecutors = 1

def job = jenkins.createProject(FreeStyleProject, "pr-preview-build")
job.addProperty(new ParametersDefinitionProperty(new StringParameterDefinition("PR_NUMBER", "")))
job.buildersList.add(new Shell('''set -eu
sleep 6
commit=$(printf '%040x' "$BUILD_NUMBER")
test "$PR_NUMBER" != 37
curl -fsS -u "preview-trigger:$TRIAL_TOKEN" --data-urlencode "description=PR $PR_NUMBER $commit" \
  "http://127.0.0.1:8080/job/pr-preview-build/$BUILD_NUMBER/submitDescription"
# PR 38 reports success but keeps the old version online.
if [ "$PR_NUMBER" != 38 ]; then echo "$commit" > "/shared/$PR_NUMBER"; fi
'''))
job.save()
jenkins.save()
