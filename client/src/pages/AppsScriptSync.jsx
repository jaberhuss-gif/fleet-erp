import { useState } from 'react';
import { previewAppsScriptSync } from '../api/client';

const labels = {
  Vehicles: 'المركبات (مرجع للربط فقط)',
  Tire_Requests: 'طلبات الإطارات',
  Tire_Inventory: 'مخزون الإطارات',
  Tire_Installations: 'تركيبات الإطارات',
  Tire_Stock_Movements: 'حركات مخزون الإطارات',
  Tire_Surveys: 'مسوحات الإطارات',
  Tire_Survey_Tires: 'تفاصيل مسوحات الإطارات'
};

export default function AppsScriptSync() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const runPreview = async () => {
    setLoading(true); setError(''); setResult(null);
    try {
      const data = await previewAppsScriptSync();
      if (!data?.success) throw new Error(data?.error || 'تعذر فحص المصدر.');
      setResult(data);
    } catch (e) {
      setError(e?.response?.data?.error || e.message || 'حدث خطأ أثناء الاتصال.');
    } finally { setLoading(false); }
  };

  return <section style={{ padding: 24, maxWidth: 1000, margin: '0 auto' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
      <div>
        <h2 style={{ margin: '0 0 8px' }}>الربط مع Google Apps Script — دائرة الإطارات فقط</h2>
        <p style={{ margin: 0, color: 'var(--text-secondary, #64748b)' }}>طلبات الإطارات تبدأ في Apps Script، وتُدار دورة الإطار والمخزون في Render. هذه الصفحة للفحص والقراءة فقط.</p>
      </div>
      <button onClick={runPreview} disabled={loading} style={{ border: 0, borderRadius: 8, padding: '11px 18px', background: '#0e6b66', color: '#fff', fontWeight: 700, cursor: loading ? 'wait' : 'pointer', opacity: loading ? .7 : 1 }}>
        {loading ? 'جارٍ فحص البيانات...' : 'فحص البيانات من Google Sheets'}
      </button>
    </div>

    <div style={{ marginTop: 20, padding: 16, borderRadius: 10, background: 'var(--card-bg, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)' }}>
      <strong>نطاق دائرة الإطارات وضوابط الأمان</strong>
      <ul style={{ marginBottom: 0, lineHeight: 1.9 }}>
        <li>يشمل طلبات الإطارات والمخزون والتركيبات وحركات المخزون والمسوح وتفاصيلها فقط.</li>
        <li>تُقرأ بيانات المركبات كمرجع للتحقق من ارتباط طلبات وسجلات الإطارات بالمركبة الصحيحة فقط.</li>
        <li>الكيلومترات والتسليمات والاستلامات والزيت والصيانة والفحوصات تبقى في Apps Script، وخارج نطاق مزامنة Render.</li>
        <li>هذه معاينة قراءة فقط: لا كتابة في قاعدة بيانات Render، ولا اتصال بـ Neon، ولا إنشاء أو تعديل أو حذف لأي رصيد.</li>
        <li>لن يبدأ أي استيراد أو مزامنة فعلية قبل تدقيق العلاقات وموافقتك.</li>
      </ul>
    </div>

    {error && <div role="alert" style={{ marginTop: 18, padding: 14, borderRadius: 8, color: '#991b1b', background: '#fee2e2' }}>{error}</div>}

    {result && <div style={{ marginTop: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <strong>نتيجة المعاينة — {result.source}</strong>
        <span style={{ color: '#64748b', fontSize: 13 }}>وقت قراءة المصدر: {result.generatedAt ? new Date(result.generatedAt).toLocaleString() : '—'}</span>
      </div>
      <div style={{ overflowX: 'auto', border: '1px solid var(--border-color, #e2e8f0)', borderRadius: 10 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
          <thead><tr style={{ background: 'var(--card-bg, #f1f5f9)' }}><th style={{ padding: 12 }}>الجدول</th><th style={{ padding: 12 }}>عدد السجلات</th><th style={{ padding: 12 }}>الحالة</th></tr></thead>
          <tbody>{result.tables.map(row => <tr key={row.name} style={{ borderTop: '1px solid var(--border-color, #e2e8f0)' }}><td style={{ padding: 12 }}>{labels[row.name] || row.name}</td><td style={{ padding: 12, fontWeight: 700 }}>{Number(row.count).toLocaleString()}</td><td style={{ padding: 12, color: '#15803d' }}>تمت القراءة</td></tr>)}</tbody>
          <tfoot><tr style={{ background: 'var(--card-bg, #f8fafc)', fontWeight: 700 }}><td style={{ padding: 12 }}>الإجمالي</td><td style={{ padding: 12 }}>{result.tables.reduce((sum, row) => sum + Number(row.count || 0), 0).toLocaleString()}</td><td style={{ padding: 12 }}>قراءة فقط</td></tr></tfoot>
        </table>
      </div>
      <p style={{ marginTop: 14, color: '#92400e', background: '#fffbeb', padding: 12, borderRadius: 8 }}>هذه معاينة فقط. لا تتم قراءة الكيلومترات أو التسليمات والاستلامات، ولا يتم استيراد أو تغيير أي سجل أو رصيد. بيانات المركبات للربط المرجعي فقط.</p>
    </div>}
  </section>;
}
