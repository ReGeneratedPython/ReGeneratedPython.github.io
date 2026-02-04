let pyodide;

async function init() {
    pyodide = await loadPyodide();
    document.getElementById("output").innerText = "System Ready. Write code and click Run.";
}
init();

async function runRGP() {
    const code = document.getElementById("editor").value;
    const output = document.getElementById("output");
    output.innerText = "Running...\n";

    if (!pyodide) {
        output.innerText = "Engine loading, please wait...";
        return;
    }

    // Kodu base64'e çeviriyoruz ki tırnak işaretleri Python tarafını patlatmasın
    const base64Code = btoa(unescape(encodeURIComponent(code)));

    const pythonBridge = `
import sys
from io import StringIO
import math, random
import base64

sys.stdout = StringIO()
variables = {}

def get_value(expr):
    expr = str(expr).strip()
    if expr.startswith("sqrt "): 
        return math.sqrt(get_value(expr[5:]))
    for var in sorted(variables.keys(), key=len, reverse=True):
        if var in expr:
            val = variables[var]
            expr = expr.replace(var, str(val))
    try:
        return eval(expr)
    except:
        return expr.strip('"')

def run_rgp():
    # Base64'ten kodu geri alıyoruz
    raw_code = base64.b64decode("${base64Code}").decode('utf-8')
    
    for line in raw_code.split('\\n'):
        line = line.strip()
        if not line or line.startswith("#"): continue
        try:
            if line.startswith("print "):
                content = line[6:].strip()
                if content.startswith("["): 
                    content = content[content.find("]")+1:].strip()
                res = "".join(str(get_value(p)) for p in content.split("+"))
                print(res)
            elif "=" in line and "if" not in line:
                parts = line.split("=", 1)
                variables[parts[0].strip()] = get_value(parts[1])
            elif line.startswith("window "):
                print(">> [SYSTEM] GUI Window Simulated.")
        except Exception as e:
            print(f"Error: {e}")

run_rgp()
sys.stdout.getvalue()
    `;

    try {
        const result = await pyodide.runPythonAsync(pythonBridge);
        output.innerText = result || "Execution finished (no output).";
    } catch (err) {
        output.innerText = "Execution Error: " + err;
    }
}