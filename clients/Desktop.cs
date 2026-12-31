// SPDX-License-Identifier: GPL-3.0-only
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed class MatrixWindow : Form {
    const string Host = "matrixchat.example";
    readonly WebView2 browser = new WebView2 { Dock = DockStyle.Fill };
    static bool Local(Uri u) => u.Scheme == "https" && u.IsDefaultPort && u.Host == Host;
    static void OpenLink(Uri u) {
        if (u.Scheme != "https" && u.Scheme != "http" && u.Scheme != "mailto") return;
        if (MessageBox.Show("Open this link in an external application?\n" + u.GetLeftPart(UriPartial.Authority),
            "Nexora", MessageBoxButtons.YesNo, MessageBoxIcon.Question) == DialogResult.Yes)
            Process.Start(new ProcessStartInfo(u.AbsoluteUri) {UseShellExecute = true});
    }
    MatrixWindow() {
        Text = "Nexora";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        ClientSize = new Size(1100, 735);
        MinimumSize = new Size(360, 480);
        StartPosition = FormStartPosition.CenterScreen;
        Controls.Add(browser);
    }
    protected override async void OnShown(EventArgs args) {
        base.OnShown(args);
        try {
            string profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MatrixChat", "WebView2");
#if QA
            profile = Path.Combine(Path.GetTempPath(), "NexoraQA-" + Guid.NewGuid());
#endif
            var env = await CoreWebView2Environment.CreateAsync(null, profile);
            await browser.EnsureCoreWebView2Async(env);
            var core = browser.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping(Host, Path.Combine(Application.StartupPath,"web"), CoreWebView2HostResourceAccessKind.Deny);
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsWebMessageEnabled = false;
            bool signingIn = false;
            core.NavigationStarting += (s,e) => {
                Uri u;
                if (Uri.TryCreate(e.Uri,UriKind.Absolute,out u)) {
                    if (Local(u)) {
                        signingIn = false;
                        Text = "Nexora";
                        return;
                    }
                    if (u.Scheme == "https") {
                        var query = System.Web.HttpUtility.ParseQueryString(u.Query);
                        Uri callback;
                        if (signingIn || (Uri.TryCreate(query["redirect_uri"] ?? query["redirectUrl"], UriKind.Absolute, out callback) && Local(callback))) {
                            Text = "Nexora — " + u.IdnHost;
                            signingIn = true;
                            return;
                        }
                    }
                }
                e.Cancel = true;
                if (u != null && e.IsUserInitiated) OpenLink(u);
            };
            core.NewWindowRequested += (s,e) => {
                e.Handled = true;
                Uri u;
                if (e.IsUserInitiated && Uri.TryCreate(e.Uri,UriKind.Absolute,out u)) OpenLink(u);
            };
            core.Navigate("https://" + Host + "/index.html#/login");
#if QA
            for (int i=0;i<35;i++) {
                await System.Threading.Tasks.Task.Delay(1000);
                if (await core.ExecuteScriptAsync("!!document.querySelector('.mx_AuthPage input, .mx_Login, .mx_AuthBody')") == "true") break;
            }
            await System.Threading.Tasks.Task.Delay(2500);

            await System.Threading.Tasks.Task.Delay(5000);
            File.WriteAllText("../desktop-check.txt", await core.ExecuteScriptAsync("JSON.stringify([location.origin,document.body.innerText.slice(0,140),document.querySelectorAll('input').length])"));
            using(var file = File.Create("../desktop.png")) await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
            Close();
#endif
        } catch(Exception ex) {
#if QA
            File.WriteAllText("../desktop-check.txt",ex.ToString());
#else
            MessageBox.Show("Cannot open Nexora. Check Microsoft Edge WebView2 Runtime.\n" + ex.Message, Text);
#endif
            Close();
        }
    }
    [STAThread]
    static void Main() {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new MatrixWindow());
    }
}
