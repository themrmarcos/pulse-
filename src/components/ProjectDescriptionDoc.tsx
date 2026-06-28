import React, { useState, useEffect } from 'react';
import { FileText, CheckCircle2, AlertTriangle, Sparkles, Loader2, ExternalLink, RefreshCw, Key } from 'lucide-react';
import { auth, googleProvider, getCachedAccessToken, setCachedAccessToken } from '../firebase';
import { signInWithPopup, User as FirebaseUser } from 'firebase/auth';

interface ProjectDescription {
  problemStatement: string;
  solutionOverview: string;
  keyFeatures: string;
  technologiesUsed: string;
  googleTechnologies: string;
}

const defaultDescription: ProjectDescription = {
  problemStatement: "High-pressure, low-friction task overload and crisis moments for students and startup founders. Traditional calendars and todo apps lack emotional and strategic intelligence during overwhelming moments.",
  solutionOverview: "Pulse Coach — an offline-first and cloud-synced proactive crisis intervention dashboard. It uses AI prioritization, workload audits, and low-friction interactive 'Rescue Steps' to guide users through overwhelming workloads and mitigate cognitive freeze.",
  keyFeatures: "1. Interactive Eisenhower Matrix Grid: Automated classification of tasks into Importance/Urgency/Effort categories.\n2. Proactive AI Conversational Coach: Continuous situational support with contextual action items and quick suggestions.\n3. Workload Schedule Auditor: Highlights time conflicts and warns of looming deadlines.\n4. Emergency Task Rescue: Instantly breaks daunting assignments into quick, hyper-focused micro-sprints.\n5. Durable Firebase Cloud Sync & Zero-Trust Security: Secure and reliable multi-device synchronization with fine-grained access rules.",
  technologiesUsed: "React (TypeScript), Vite, Tailwind CSS, Express (Backend proxy for model chats), Lucide-react icons, Motion animations.",
  googleTechnologies: "1. Google Gemini API: Powers the AI companion, action steps generation, and calendar conflict auditing.\n2. Firebase Firestore Database: Durable zero-trust real-time cloud data storage.\n3. Firebase Authentication: Secure Google Sign-In identity provider.\n4. Google Workspace APIs: Google Docs and Google Drive APIs to dynamically generate project summaries."
};

export default function ProjectDescriptionDoc() {
  const [docData, setDocData] = useState<ProjectDescription>(defaultDescription);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [createdDocUrl, setCreatedDocUrl] = useState<string | null>(null);
  const [createdDocId, setCreatedDocId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [accessToken, setAccessToken] = useState<string | null>(getCachedAccessToken());

  // Listen to token cache on mount
  useEffect(() => {
    const token = getCachedAccessToken();
    if (token) {
      setAccessToken(token);
    }
  }, []);

  const handleSignInAndAuthorize = async () => {
    setExportError(null);
    setStatusMessage('Initiating authorization popup...');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      // Retrieve the credential to extract the access token
      const credential = (result as any)._tokenResponse?.oauthAccessToken || 
                         (result as any).credential?.accessToken;
      
      const token = credential || null;
      if (token) {
        setCachedAccessToken(token);
        setAccessToken(token);
        setStatusMessage('Authorization successful!');
      } else {
        throw new Error('Could not extract access token from Google sign-in response.');
      }
    } catch (err: any) {
      console.error('Authorization failed:', err);
      setExportError(err.message || 'Google authorization failed. Ensure popups are allowed.');
      setStatusMessage('');
    }
  };

  const handleExportToGoogleDoc = async () => {
    if (!accessToken) {
      setExportError('Access token missing. Please authorize first.');
      return;
    }

    setIsExporting(true);
    setExportError(null);
    setCreatedDocUrl(null);
    setCreatedDocId(null);
    setStatusMessage('Creating a blank Google Document...');

    try {
      // 1. Create Google Doc
      const createRes = await fetch('https://docs.googleapis.com/v1/documents', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: `Pulse Coach - Project Submission Description`
        })
      });

      if (!createRes.ok) {
        const errorDetail = await createRes.text();
        throw new Error(`Docs API error: ${createRes.status} - ${errorDetail}`);
      }

      const document = await createRes.json();
      const documentId = document.documentId;
      setCreatedDocId(documentId);

      setStatusMessage('Document created! Formatting content structure...');

      // 2. Format content
      const fullText = `PULSE COACH - PROJECT SUBMISSION SUMMARY
===================================================================
Generated on: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}

PROBLEM STATEMENT SELECTED
-------------------------------------------------------------------
${docData.problemStatement}


SOLUTION OVERVIEW
-------------------------------------------------------------------
${docData.solutionOverview}


KEY FEATURES
-------------------------------------------------------------------
${docData.keyFeatures}


TECHNOLOGIES USED
-------------------------------------------------------------------
${docData.technologiesUsed}


GOOGLE TECHNOLOGIES UTILIZED
-------------------------------------------------------------------
${docData.googleTechnologies}

===================================================================
Developed using Google AI Studio & Cloud Run containers.
`;

      // 3. Batch Update Google Doc with content
      setStatusMessage('Uploading project description payload to Google Doc...');
      const updateRes = await fetch(`https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          requests: [
            {
              insertText: {
                text: fullText,
                location: {
                  index: 1
                }
              }
            }
          ]
        })
      });

      if (!updateRes.ok) {
        const errorDetail = await updateRes.text();
        throw new Error(`Docs Update API error: ${updateRes.status} - ${errorDetail}`);
      }

      setStatusMessage('Finalizing document permissions...');
      
      const docUrl = `https://docs.google.com/document/d/${documentId}/edit`;
      setCreatedDocUrl(docUrl);
      setStatusMessage('Export completed successfully!');

    } catch (err: any) {
      console.error('Export Error:', err);
      setExportError(err.message || 'An unexpected error occurred during Google Doc generation.');
      setStatusMessage('');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div id="project-description-google-doc-container" className="bg-dark-card border border-white/10 p-6 relative overflow-hidden">
      <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4 justify-between flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/5 text-neon border border-white/10">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black font-display text-white uppercase tracking-widest">SUBMIT PROJECT DESCRIPTION TO GOOGLE DOC</h2>
            <p className="text-[10px] text-white/40 uppercase tracking-wider">Export your official hackathon/assignment submission summary directly into a Google Doc.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-mono bg-white/5 text-white/50 px-2.5 py-1 uppercase tracking-widest border border-white/10">
            {accessToken ? '● GOOGLE API AUTHORIZED' : '○ GOOGLE AUTH REQUIRED'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* EDITABLE FORM */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-[#F5F5F5] font-mono uppercase tracking-widest flex items-center gap-1.5 border-b border-white/5 pb-2">
            <Sparkles className="w-3.5 h-3.5 text-neon" />
            1. Configure Submission Sections
          </h3>

          <div>
            <label className="block text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Problem Statement Selected</label>
            <textarea
              id="doc-problem-statement"
              rows={2}
              value={docData.problemStatement}
              onChange={(e) => setDocData({ ...docData, problemStatement: e.target.value })}
              className="w-full bg-[#1A1A1A] border border-white/10 text-xs text-white/90 p-2.5 rounded-none focus:outline-hidden focus:border-neon font-mono leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Solution Overview</label>
            <textarea
              id="doc-solution-overview"
              rows={3}
              value={docData.solutionOverview}
              onChange={(e) => setDocData({ ...docData, solutionOverview: e.target.value })}
              className="w-full bg-[#1A1A1A] border border-white/10 text-xs text-white/90 p-2.5 rounded-none focus:outline-hidden focus:border-neon font-mono leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Key Features</label>
            <textarea
              id="doc-key-features"
              rows={4}
              value={docData.keyFeatures}
              onChange={(e) => setDocData({ ...docData, keyFeatures: e.target.value })}
              className="w-full bg-[#1A1A1A] border border-white/10 text-xs text-white/90 p-2.5 rounded-none focus:outline-hidden focus:border-neon font-mono leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Technologies Used</label>
            <textarea
              id="doc-technologies-used"
              rows={2}
              value={docData.technologiesUsed}
              onChange={(e) => setDocData({ ...docData, technologiesUsed: e.target.value })}
              className="w-full bg-[#1A1A1A] border border-white/10 text-xs text-white/90 p-2.5 rounded-none focus:outline-hidden focus:border-neon font-mono leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Google Technologies Utilized</label>
            <textarea
              id="doc-google-technologies"
              rows={3}
              value={docData.googleTechnologies}
              onChange={(e) => setDocData({ ...docData, googleTechnologies: e.target.value })}
              className="w-full bg-[#1A1A1A] border border-white/10 text-xs text-white/90 p-2.5 rounded-none focus:outline-hidden focus:border-neon font-mono leading-relaxed"
            />
          </div>
        </div>

        {/* EXPORT ACTION STATUS & LIVE DOC PREVIEW */}
        <div className="space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-[#F5F5F5] font-mono uppercase tracking-widest flex items-center gap-1.5 border-b border-white/5 pb-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-neon" />
              2. Export Controls & Validation
            </h3>

            {/* Error message */}
            {exportError && (
              <div className="bg-rose-500/15 border border-rose-500/30 text-rose-300 p-3.5 flex items-start gap-2.5 font-mono text-[11px] leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">GOOGLE OAUTH SYNC FAILED</p>
                  <p className="mt-1">{exportError}</p>
                </div>
              </div>
            )}

            {/* Successful Export Container */}
            {createdDocUrl && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 p-4 space-y-3 font-mono">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-neon shrink-0" />
                  <p className="font-bold text-xs uppercase tracking-wider">GOOGLE DOCUMENT CREATED SUCCESSFULLY!</p>
                </div>
                <p className="text-[11px] text-white/70 leading-relaxed">
                  The document has been created and populated in your personal Google Drive account. Open it below to review and share.
                </p>
                <div className="pt-1">
                  <a
                    id="link-google-doc"
                    href={createdDocUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-neon hover:bg-white text-black font-bold text-[11px] px-4 py-2 uppercase tracking-wider transition-all"
                  >
                    Open Google Doc
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}

            {/* Status updates */}
            {statusMessage && (
              <div className="bg-white/5 border border-white/10 p-3.5 font-mono text-[10px] text-white/70 uppercase tracking-wider flex items-center gap-2.5">
                {isExporting ? (
                  <Loader2 className="w-4 h-4 text-neon animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-neon" />
                )}
                {statusMessage}
              </div>
            )}
          </div>

          <div className="border border-white/10 p-4 bg-[#111] space-y-4 font-mono text-[11px] flex-1 flex flex-col justify-between mt-4">
            <div>
              <span className="text-[9px] text-white/40 uppercase tracking-widest font-bold">Document Title Output</span>
              <p className="text-xs text-white/90 font-bold mt-1 uppercase tracking-tight">Pulse Coach - Project Submission Description</p>
              
              <div className="border-t border-white/10 my-3"></div>
              
              <span className="text-[9px] text-white/40 uppercase tracking-widest font-bold">Workspace Authentication status</span>
              <p className="text-white/70 mt-1 leading-relaxed">
                {accessToken 
                  ? 'Authenticated. Pulse possesses current active credentials to create files on Google Drive and write documents in Google Docs.'
                  : 'Disconnected. Google Workspace account must be authorized before submission.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              {!accessToken ? (
                <button
                  id="btn-authorize-google-workspace"
                  onClick={handleSignInAndAuthorize}
                  className="flex-1 flex items-center justify-center gap-2 bg-white text-black hover:bg-neon hover:text-black font-bold text-xs py-2.5 px-4 transition-all uppercase tracking-wider cursor-pointer"
                >
                  <Key className="w-3.5 h-3.5" />
                  Authorize Google Drive & Docs
                </button>
              ) : (
                <>
                  <button
                    id="btn-reauthorize-google-workspace"
                    onClick={handleSignInAndAuthorize}
                    title="Change Google account or renew access token"
                    className="bg-white/5 hover:bg-white/10 text-white/80 border border-white/10 py-2.5 px-3.5 transition-all uppercase cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    id="btn-submit-google-doc"
                    onClick={handleExportToGoogleDoc}
                    disabled={isExporting}
                    className="flex-1 flex items-center justify-center gap-2 bg-neon hover:bg-white text-black disabled:bg-white/10 disabled:text-white/40 font-bold text-xs py-2.5 px-4 transition-all uppercase tracking-wider cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isExporting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Generating Document...
                      </>
                    ) : (
                      <>
                        <FileText className="w-3.5 h-3.5" />
                        Submit & Create Google Doc
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
