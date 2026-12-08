import { useState } from 'react';
import { previewAppsScriptSync } from '../api/client';

const labels = {
  Tire_Requests: 'طلبات الإطارات',
  Tire_Inventory: 'سجل الإطارات',
  Tire_Installations: 'تركيبات الإطارات',
  Tire_Stock_Movements: 'حركات الإطارات',
  Tire_Surveys: 'مسوحات الإطارات',
  Tire_Survey_Tires: 'تفاصيل المسوحات'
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
        <h2 style={{ margin: '0 0 8px' }}>الربط مع Google Sheets — الإطارات فقط</h2>
        <p style={{ margin: 0, color: 'var(--text-secondary, #64748b)' }}>المصدر الوحيد: Google Apps Script Fleet ERP. الفحص يقتصر على بيانات الإطارات، وهو للقراءة فقط.</p>
      </div>
      <button onClick={runPreview} disabled={loading} style={{ border: 0, borderRadius: 8, padding: '11px 18px', background: '#0e6b66', color: '#fff', fontWeight: 700, cursor: loading ? 'wait' : 'pointer', opacity: loading ? .7 : 1 }}>
        {loading ? 'جارٍ فحص بيانات الإطارات...' : 'فحص بيانات الإطارات من Google Sheets'}
      </button>
    </div>

    <div style={{ marginTop: 20, padding: 16, borderRadius: 10, background: 'var(--card-bg, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)' }}>
      <strong>نطاق الفحص وضوابط الأمان</strong>
      <ul style={{ marginBottom: 0, lineHeight: 1.9 }}>
        <li>يشمل فقط: طلبات الإطارات، سجل الإطارات، التركيبات، حركات الإطارات، المسوحات وتفاصيلها.</li>
        <li>لا يتم سحب المركبات أو التسليمات أو الكيلومترات أو الزيت أو الصيانة أو البلاغات أو الفحوصات.</li>
        <li>بيانات المركبات الموجودة في النظام تُستخدم للتحقق من الربط فقط، ولا يتم استيرادها أو تعديلها.</li>
        <li>لا توجد كتابة في قاعدة بيانات Render، ولا اتصال بـ Neon، ولا تغيير لأرصدة المخزون.</li>
        <li>المعاينة تعرض أعداد السجلات فقط، ولا تعرض البيانات الشخصية.</li>
      </ul>
    </div>

    {error && <div role="alert" style={{ marginTop: 18, padding: 14, borderRadius: 8, color: '#991b1b', background: '#fee2e2' }}>{error}</div>}

    {result && <div style={{ marginTop: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <strong>نتيجة معاينة الإطارات — {result.source}</strong>
        <span style={{ color: '#64748b', fontSize: 13 }}>وقت قراءة المصدر: {result.generatedAt ? new Date(result.generatedAt).toLocaleString() : '—'}</span>
      </div>
      <div style={{ overflowX: 'auto', border: '1px solid var(--border-color, #e2e8f0)', borderRadius: 10 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
          <thead><tr style={{ background: 'var(--card-bg, #f1f5f9)' }}><th style={{ padding: 12 }}>الجدول</th><th style={{ padding: 12 }}>عدد السجلات</th><th style={{ padding: 12 }}>الحالة</th></tr></thead>
          <tbody>{result.tables.map(row => <tr key={row.name} style={{ borderTop: '1px solid var(--border-color, #e2e8f0)' }}><td style={{ padding: 12 }}>{labels[row.name] || row.name}</td><td style={{ padding: 12, fontWeight: 700 }}>{Number(row.count).toLocaleString()}</td><td style={{ padding: 12, color: '#15803d' }}>تمت القراءة</td></tr>)}</tbody>
          <tfoot><tr style={{ background: 'var(--card-bg, #f8fafc)', fontWeight: 700 }}><td style={{ padding: 12 }}>الإجمالي</td><td style={{ padding: 12 }}>{result.tables.reduce((sum, row) => sum + Number(row.count || 0), 0).toLocaleString()}</td><td style={{ padding: 12 }}>قراءة فقط</td></tr></tfoot>
        </table>
      </div>
      <p style={{ marginTop: 14, color: '#92400e', background: '#fffbeb', padding: 12, borderRadius: 8 }}>هذه معاينة فقط. لم يتم استيراد أي سجل أو تغيير أي رصيد. سيتم فحص ربط الإطارات بالمركبات الموجودة قبل التفكير في الاستيراد.</p>
    </div>}
  </section>;
}
