@echo off
REM IS SYSTEM cleanup: deletes pages and components that were removed
REM (employee portal, GPS map, inbox, billing, signup, marketing pages, 3D scenes).
REM Run once from D:\is2, then run: npm install
cd /d "%~dp0"

if exist "ASSETS.md" del /q "ASSETS.md"
if exist "MOTION_REGISTRY.md" del /q "MOTION_REGISTRY.md"
if exist "public\sw.js" del /q "public\sw.js"
if exist "src\app\about-impact\page.tsx" del /q "src\app\about-impact\page.tsx"
if exist "src\app\api\applicants\route.ts" del /q "src\app\api\applicants\route.ts"
if exist "src\app\api\auth\register\route.ts" del /q "src\app\api\auth\register\route.ts"
if exist "src\app\api\broadcasts\route.ts" del /q "src\app\api\broadcasts\route.ts"
if exist "src\app\api\privacy\route.ts" del /q "src\app\api\privacy\route.ts"
if exist "src\app\api\registrations\route.ts" del /q "src\app\api\registrations\route.ts"
if exist "src\app\api\tips\route.ts" del /q "src\app\api\tips\route.ts"
if exist "src\app\app\admin\page.tsx" del /q "src\app\app\admin\page.tsx"
if exist "src\app\app\assistant\page.tsx" del /q "src\app\app\assistant\page.tsx"
if exist "src\app\app\billing\page.tsx" del /q "src\app\app\billing\page.tsx"
if exist "src\app\app\directory\page.tsx" del /q "src\app\app\directory\page.tsx"
if exist "src\app\app\hospitality\page.tsx" del /q "src\app\app\hospitality\page.tsx"
if exist "src\app\app\inbox\page.tsx" del /q "src\app\app\inbox\page.tsx"
if exist "src\app\app\map\page.tsx" del /q "src\app\app\map\page.tsx"
if exist "src\app\app\monitoring\page.tsx" del /q "src\app\app\monitoring\page.tsx"
if exist "src\app\app\planning\page.tsx" del /q "src\app\app\planning\page.tsx"
if exist "src\app\app\portal\page.tsx" del /q "src\app\app\portal\page.tsx"
if exist "src\app\app\privacy\page.tsx" del /q "src\app\app\privacy\page.tsx"
if exist "src\app\app\recruitment\page.tsx" del /q "src\app\app\recruitment\page.tsx"
if exist "src\app\app\registrations\page.tsx" del /q "src\app\app\registrations\page.tsx"
if exist "src\app\app\shifts\page.tsx" del /q "src\app\app\shifts\page.tsx"
if exist "src\app\contact\page.tsx" del /q "src\app\contact\page.tsx"
if exist "src\app\faq\page.tsx" del /q "src\app\faq\page.tsx"
if exist "src\app\forgot-password\page.tsx" del /q "src\app\forgot-password\page.tsx"
if exist "src\app\m\page.tsx" del /q "src\app\m\page.tsx"
if exist "src\app\manifest.ts" del /q "src\app\manifest.ts"
if exist "src\app\onboarding\page.tsx" del /q "src\app\onboarding\page.tsx"
if exist "src\app\register\[token]\page.tsx" del /q "src\app\register\[token]\page.tsx"
if exist "src\app\signup\page.tsx" del /q "src\app\signup\page.tsx"
if exist "src\app\worker\page.tsx" del /q "src\app\worker\page.tsx"
if exist "src\components\landing\CoastalFooter.tsx" del /q "src\components\landing\CoastalFooter.tsx"
if exist "src\components\landing\DayAtResortSection.tsx" del /q "src\components\landing\DayAtResortSection.tsx"
if exist "src\components\landing\EditorialSections.tsx" del /q "src\components\landing\EditorialSections.tsx"
if exist "src\components\landing\HeroSection.tsx" del /q "src\components\landing\HeroSection.tsx"
if exist "src\components\landing\ImpactSections.tsx" del /q "src\components\landing\ImpactSections.tsx"
if exist "src\components\landing\ModulesGrid.tsx" del /q "src\components\landing\ModulesGrid.tsx"
if exist "src\components\landing\Navbar.tsx" del /q "src\components\landing\Navbar.tsx"
if exist "src\components\landing\PricingFaq.tsx" del /q "src\components\landing\PricingFaq.tsx"
if exist "src\components\landing\TheDiveSection.tsx" del /q "src\components\landing\TheDiveSection.tsx"
if exist "src\components\landing\WorkerGallery.tsx" del /q "src\components\landing\WorkerGallery.tsx"
if exist "src\components\motion\Counter.tsx" del /q "src\components\motion\Counter.tsx"
if exist "src\components\motion\Cursor.tsx" del /q "src\components\motion\Cursor.tsx"
if exist "src\components\motion\GeofenceRadar.tsx" del /q "src\components\motion\GeofenceRadar.tsx"
if exist "src\components\motion\Magnetic.tsx" del /q "src\components\motion\Magnetic.tsx"
if exist "src\components\motion\Marquee.tsx" del /q "src\components\motion\Marquee.tsx"
if exist "src\components\motion\OceanClock.tsx" del /q "src\components\motion\OceanClock.tsx"
if exist "src\components\motion\PageTransition.tsx" del /q "src\components\motion\PageTransition.tsx"
if exist "src\components\motion\Reveal.tsx" del /q "src\components\motion\Reveal.tsx"
if exist "src\components\motion\SmoothScroll.tsx" del /q "src\components\motion\SmoothScroll.tsx"
if exist "src\components\motion\TiltCard.tsx" del /q "src\components\motion\TiltCard.tsx"
if exist "src\components\motion\WaveCanvas.tsx" del /q "src\components\motion\WaveCanvas.tsx"
if exist "src\components\onboarding\OnboardingWizard.tsx" del /q "src\components\onboarding\OnboardingWizard.tsx"
if exist "src\components\public\RegistrationForm.tsx" del /q "src\components\public\RegistrationForm.tsx"
if exist "src\components\three\CoastalScene.tsx" del /q "src\components\three\CoastalScene.tsx"
if exist "src\components\three\Island.tsx" del /q "src\components\three\Island.tsx"
if exist "src\components\three\ResortZone3DMap.tsx" del /q "src\components\three\ResortZone3DMap.tsx"
if exist "src\components\worker\SwipeAttendanceCard.tsx" del /q "src\components\worker\SwipeAttendanceCard.tsx"
if exist "src\components\worker\WorkerApp.tsx" del /q "src\components\worker\WorkerApp.tsx"
if exist "src\components\workspaces\AssistantWorkspace.tsx" del /q "src\components\workspaces\AssistantWorkspace.tsx"
if exist "src\components\workspaces\BillingPanel.tsx" del /q "src\components\workspaces\BillingPanel.tsx"
if exist "src\components\workspaces\BroadcastInbox.tsx" del /q "src\components\workspaces\BroadcastInbox.tsx"
if exist "src\components\workspaces\EmployeePortal.tsx" del /q "src\components\workspaces\EmployeePortal.tsx"
if exist "src\components\workspaces\GateConsole.tsx" del /q "src\components\workspaces\GateConsole.tsx"
if exist "src\components\workspaces\HospitalityDashboard.tsx" del /q "src\components\workspaces\HospitalityDashboard.tsx"
if exist "src\components\workspaces\PlanningRecruitment.tsx" del /q "src\components\workspaces\PlanningRecruitment.tsx"
if exist "src\components\workspaces\PrivacyWorkspace.tsx" del /q "src\components\workspaces\PrivacyWorkspace.tsx"
if exist "src\components\workspaces\RegistrationsWorkspace.tsx" del /q "src\components\workspaces\RegistrationsWorkspace.tsx"
if exist "src\components\workspaces\StaffDirectory.tsx" del /q "src\components\workspaces\StaffDirectory.tsx"
if exist "src\components\workspaces\TipsLedger.tsx" del /q "src\components\workspaces\TipsLedger.tsx"
if exist "src\components\workspaces\ZoneMapWorkspace.tsx" del /q "src\components\workspaces\ZoneMapWorkspace.tsx"
if exist "src\types\three-jsx.d.ts" del /q "src\types\three-jsx.d.ts"

REM Remove folders that are now empty
if exist "src\app\api\auth\register" rmdir "src\app\api\auth\register" 2>nul
if exist "src\app\api\tips" rmdir "src\app\api\tips" 2>nul
if exist "src\app\api\applicants" rmdir "src\app\api\applicants" 2>nul
if exist "src\app\app\recruitment" rmdir "src\app\app\recruitment" 2>nul
if exist "src\app\app\admin" rmdir "src\app\app\admin" 2>nul
if exist "src\app\api\privacy" rmdir "src\app\api\privacy" 2>nul
if exist "src\app\app\portal" rmdir "src\app\app\portal" 2>nul
if exist "src\app\app\hospitality" rmdir "src\app\app\hospitality" 2>nul
if exist "src\app\app\directory" rmdir "src\app\app\directory" 2>nul
if exist "src\app\api\registrations" rmdir "src\app\api\registrations" 2>nul
if exist "src\app\app\assistant" rmdir "src\app\app\assistant" 2>nul
if exist "src\app\app\inbox" rmdir "src\app\app\inbox" 2>nul
if exist "src\app\app\shifts" rmdir "src\app\app\shifts" 2>nul
if exist "src\app\api\auth" rmdir "src\app\api\auth" 2>nul
if exist "src\app\app\planning" rmdir "src\app\app\planning" 2>nul
if exist "src\app\register\[token]" rmdir "src\app\register\[token]" 2>nul
if exist "src\app\app\billing" rmdir "src\app\app\billing" 2>nul
if exist "src\app\app\monitoring" rmdir "src\app\app\monitoring" 2>nul
if exist "src\app\app\registrations" rmdir "src\app\app\registrations" 2>nul
if exist "src\app\api\broadcasts" rmdir "src\app\api\broadcasts" 2>nul
if exist "src\app\app\map" rmdir "src\app\app\map" 2>nul
if exist "src\app\app\privacy" rmdir "src\app\app\privacy" 2>nul
if exist "src\app\onboarding" rmdir "src\app\onboarding" 2>nul
if exist "src\components\workspaces" rmdir "src\components\workspaces" 2>nul
if exist "src\components\landing" rmdir "src\components\landing" 2>nul
if exist "src\app\worker" rmdir "src\app\worker" 2>nul
if exist "src\app\faq" rmdir "src\app\faq" 2>nul
if exist "src\components\worker" rmdir "src\components\worker" 2>nul
if exist "src\components\three" rmdir "src\components\three" 2>nul
if exist "src\app\signup" rmdir "src\app\signup" 2>nul
if exist "src\components\public" rmdir "src\components\public" 2>nul
if exist "src\components\motion" rmdir "src\components\motion" 2>nul
if exist "src\app\m" rmdir "src\app\m" 2>nul
if exist "src\app\forgot-password" rmdir "src\app\forgot-password" 2>nul
if exist "src\app\about-impact" rmdir "src\app\about-impact" 2>nul
if exist "src\app\app" rmdir "src\app\app" 2>nul
if exist "src\app\register" rmdir "src\app\register" 2>nul
if exist "src\components\onboarding" rmdir "src\components\onboarding" 2>nul
if exist "src\app\contact" rmdir "src\app\contact" 2>nul
if exist "src\app\api" rmdir "src\app\api" 2>nul
if exist "src\app" rmdir "src\app" 2>nul
if exist "src\components" rmdir "src\components" 2>nul
if exist "src\types" rmdir "src\types" 2>nul
if exist "src" rmdir "src" 2>nul
if exist "public" rmdir "public" 2>nul

REM Old build output and the old session table are no longer needed
if exist ".next" rmdir /s /q ".next"
echo.
echo Cleanup done. Now run:  npm install  then  npm run dev
pause
