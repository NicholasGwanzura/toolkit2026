'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Plus, X } from 'lucide-react';
import { SHOW_TECHNICIAN_SKILLS, TECHNICIAN_SKILLS } from '@/lib/technician-skills';
import { ZIMBABWE_PROVINCES, TECHNICIAN_SPECIALIZATIONS } from '@/constants/registry';
import { useToast } from '@/components/ui/Toast';
import { createTechnician } from '@/lib/api';
import { SectorSurveyFields, isSectorSurveyComplete } from '@/components/technician/SectorSurveyFields';
import type { TechnicianSurveyData } from '@/types/index';
import { controlClass } from '@/components/ui/field-styles';

export default function AddTechnicianPage() {
  const router = useRouter();
  const { success, error } = useToast();
  const [formData, setFormData] = useState({
    name: '',
    nationalId: '',
    registrationNumber: '',
    province: '',
    district: '',
    region: '',
    contactNumber: '',
    email: '',
    specialization: '',
    technicianSkills: '',
    employmentStatus: 'employed',
    employer: '',
    certifications: [] as Array<{
      name: string;
      issuingBody: string;
      dateIssued: string;
      expiryDate: string;
      certificateNumber: string;
    }>,
    trainingHistory: [] as Array<{
      courseName: string;
      provider: string;
      dateCompleted: string;
      duration: string;
      certificateNumber: string;
    }>
  });
  const [surveyData, setSurveyData] = useState<TechnicianSurveyData>({});

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const province = e.target.value;
    setFormData(prev => ({
      ...prev,
      province,
      district: '',
      region: province
    }));
  };

  const handleAddCertification = () => {
    setFormData(prev => ({
      ...prev,
      certifications: [...prev.certifications, {
        name: '',
        issuingBody: '',
        dateIssued: '',
        expiryDate: '',
        certificateNumber: ''
      }]
    }));
  };

  const handleRemoveCertification = (index: number) => {
    setFormData(prev => ({
      ...prev,
      certifications: prev.certifications.filter((_, i) => i !== index)
    }));
  };

  const handleCertificationChange = (index: number, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      certifications: prev.certifications.map((cert, i) =>
        i === index ? { ...cert, [field]: value } : cert
      )
    }));
  };

  const handleAddTraining = () => {
    setFormData(prev => ({
      ...prev,
      trainingHistory: [...prev.trainingHistory, {
        courseName: '',
        provider: '',
        dateCompleted: '',
        duration: '',
        certificateNumber: ''
      }]
    }));
  };

  const handleRemoveTraining = (index: number) => {
    setFormData(prev => ({
      ...prev,
      trainingHistory: prev.trainingHistory.filter((_, i) => i !== index)
    }));
  };

  const handleTrainingChange = (index: number, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      trainingHistory: prev.trainingHistory.map((training, i) =>
        i === index ? { ...training, [field]: value } : training
      )
    }));
  };

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.nationalId || !formData.registrationNumber || !formData.specialization) {
      error('Please fill in all required fields (Name, National ID, Registration Number, RAC Sub-sector)');
      return;
    }
    if (!formData.province || !formData.district) {
      error('Please select a province and district.');
      return;
    }
    if (!isSectorSurveyComplete(surveyData)) {
      error('Please complete every Sector Survey question — it is required for every technician added to the registry.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createTechnician({
        name: formData.name,
        nationalId: formData.nationalId,
        registrationNumber: formData.registrationNumber,
        region: formData.region || formData.province,
        province: formData.province,
        district: formData.district,
        contactNumber: formData.contactNumber,
        email: formData.email || undefined,
        specialization: formData.specialization,
        technicianSkills: formData.technicianSkills || undefined,
        employmentStatus: formData.employmentStatus as 'employed' | 'self-employed' | 'unemployed',
        employer: formData.employer || undefined,
        certifications: formData.certifications.map((c, i) => ({
          ...c,
          id: `cert-${Date.now()}-${i}`,
          status: 'valid' as const,
        })),
        trainingHistory: formData.trainingHistory.map((t, i) => ({
          ...t,
          id: `train-${Date.now()}-${i}`,
        })),
        refrigerantsHandled: [],
        status: 'pending',
        surveyData,
      });

      success(`${created.name} has been added to the registry (pending approval)`);
      router.push('/technician-registry/manage');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save technician.';
      error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedProvince = ZIMBABWE_PROVINCES.find(p => p.name === formData.province);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.push('/technician-registry/manage')}
          className="p-2 rounded-full hover:bg-[#F5F5F4] transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-[#57534E]" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-[#1C1917]">Add New Technician</h1>
          <p className="text-[#78716C] mt-1">Register a new technician in the national registry</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Information */}
        <div className="bg-white border border-[#E5E0DB] rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-[#1C1917] mb-4">Personal Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Full Name *</label>
              <input
                type="text"
                name="name"
                required
                className={controlClass('input')}
                value={formData.name}
                onChange={handleInputChange}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1C1917] mb-1.5">National ID *</label>
              <input
                type="text"
                name="nationalId"
                required
                className={controlClass('input')}
                value={formData.nationalId}
                onChange={handleInputChange}
                placeholder="e.g. 12-3456789A12"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Registration Number *</label>
              <input
                type="text"
                name="registrationNumber"
                required
                className={controlClass('input')}
                value={formData.registrationNumber}
                onChange={handleInputChange}
                placeholder="e.g. ZIM/TECH/2024/001"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1C1917] mb-1.5">RAC Sub-sector *</label>
              <select
                name="specialization"
                required
                className={controlClass('select')}
                value={formData.specialization}
                onChange={handleInputChange}
              >
                <option value="">Select RAC sub-sector</option>
                {TECHNICIAN_SPECIALIZATIONS.map(spec => (
                  <option key={spec} value={spec}>{spec}</option>
                ))}
              </select>
            </div>
            {SHOW_TECHNICIAN_SKILLS && <div>
              <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Technician Skills</label>
              <select
                name="technicianSkills"
                className={controlClass('select')}
                value={formData.technicianSkills}
                onChange={handleInputChange}
              >
                <option value="">Not recorded</option>
                {TECHNICIAN_SKILLS.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>}
            <div>
              <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Contact Number *</label>
              <input
                type="tel"
                name="contactNumber"
                required
                className={controlClass('input')}
                value={formData.contactNumber}
                onChange={handleInputChange}
                placeholder="+263 77 123 4567"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Email</label>
              <input
                type="email"
                name="email"
                className={controlClass('input')}
                value={formData.email}
                onChange={handleInputChange}
                placeholder="email@example.com"
              />
            </div>
          </div>
        </div>

        {/* Employment Information */}
        <div className="bg-white border border-[#E5E0DB] rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-[#1C1917] mb-4">Employment Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Employment Status *</label>
              <select
                name="employmentStatus"
                required
                className={controlClass('select')}
                value={formData.employmentStatus}
                onChange={handleInputChange}
              >
                <option value="employed">Employed</option>
                <option value="self-employed">Self-Employed</option>
                <option value="unemployed">Unemployed</option>
              </select>
            </div>
            {formData.employmentStatus !== 'unemployed' && (
              <div>
                <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Employer</label>
                <input
                  type="text"
                  name="employer"
                  className={controlClass('input')}
                  value={formData.employer}
                  onChange={handleInputChange}
                />
              </div>
            )}
          </div>
        </div>

        {/* Location */}
        <div className="bg-white border border-[#E5E0DB] rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-[#1C1917] mb-4">Location</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Province *</label>
              <select
                name="province"
                required
                className={controlClass('select')}
                value={formData.province}
                onChange={handleProvinceChange}
              >
                <option value="">Select province</option>
                {ZIMBABWE_PROVINCES.map(province => (
                  <option key={province.id} value={province.name}>{province.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1C1917] mb-1.5">District *</label>
              <select
                name="district"
                required
                className={controlClass('select')}
                value={formData.district}
                onChange={handleInputChange}
                disabled={!selectedProvince}
              >
                <option value="">Select district</option>
                {selectedProvince?.districts.map(district => (
                  <option key={district} value={district}>{district}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Region *</label>
              <input
                type="text"
                name="region"
                required
                className={controlClass('input')}
                value={formData.region}
                onChange={handleInputChange}
                disabled
              />
            </div>
          </div>
        </div>

        {/* Sector Survey */}
        <div className="bg-white border border-[#E5E0DB] rounded-xl shadow-sm p-6">
          <SectorSurveyFields value={surveyData} onChange={setSurveyData} required />
        </div>

        {/* Certifications */}
        <div className="bg-white border border-[#E5E0DB] rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#1C1917]">Certifications</h2>
            <button
              type="button"
              onClick={handleAddCertification}
              className="px-3 py-2 rounded-lg bg-[#1C1917] text-white hover:bg-[#44403C] transition-colors flex items-center gap-1"
            >
              <Plus className="h-4 w-4" />
              Add Certification
            </button>
          </div>
          <div className="space-y-4">
            {formData.certifications.map((cert, index) => (
              <div key={index} className="border border-[#E5E0DB] p-4">
                <div className="flex justify-end mb-3">
                  <button
                    type="button"
                    onClick={() => handleRemoveCertification(index)}
                    className="p-1 rounded-full text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Certificate Name *</label>
                    <input
                      type="text"
                      required
                      className={controlClass('input')}
                      value={cert.name}
                      onChange={(e) => handleCertificationChange(index, 'name', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Issuing Body *</label>
                    <input
                      type="text"
                      required
                      className={controlClass('input')}
                      value={cert.issuingBody}
                      onChange={(e) => handleCertificationChange(index, 'issuingBody', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Certificate Number *</label>
                    <input
                      type="text"
                      required
                      className={controlClass('input')}
                      value={cert.certificateNumber}
                      onChange={(e) => handleCertificationChange(index, 'certificateNumber', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Date Issued *</label>
                    <input
                      type="date"
                      required
                      className={controlClass('input')}
                      value={cert.dateIssued}
                      onChange={(e) => handleCertificationChange(index, 'dateIssued', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Expiry Date *</label>
                    <input
                      type="date"
                      required
                      className={controlClass('input')}
                      value={cert.expiryDate}
                      onChange={(e) => handleCertificationChange(index, 'expiryDate', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Training History */}
        <div className="bg-white border border-[#E5E0DB] rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#1C1917]">Training History</h2>
            <button
              type="button"
              onClick={handleAddTraining}
              className="px-3 py-2 rounded-lg bg-[#1C1917] text-white hover:bg-[#44403C] transition-colors flex items-center gap-1"
            >
              <Plus className="h-4 w-4" />
              Add Training
            </button>
          </div>
          <div className="space-y-4">
            {formData.trainingHistory.map((training, index) => (
              <div key={index} className="border border-[#E5E0DB] p-4">
                <div className="flex justify-end mb-3">
                  <button
                    type="button"
                    onClick={() => handleRemoveTraining(index)}
                    className="p-1 rounded-full text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Course Name *</label>
                    <input
                      type="text"
                      required
                      className={controlClass('input')}
                      value={training.courseName}
                      onChange={(e) => handleTrainingChange(index, 'courseName', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Training Provider *</label>
                    <input
                      type="text"
                      required
                      className={controlClass('input')}
                      value={training.provider}
                      onChange={(e) => handleTrainingChange(index, 'provider', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Date Completed *</label>
                    <input
                      type="date"
                      required
                      className={controlClass('input')}
                      value={training.dateCompleted}
                      onChange={(e) => handleTrainingChange(index, 'dateCompleted', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Duration *</label>
                    <input
                      type="text"
                      required
                      className={controlClass('input')}
                      value={training.duration}
                      onChange={(e) => handleTrainingChange(index, 'duration', e.target.value)}
                      placeholder="e.g. 40 hours"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Certificate Number</label>
                    <input
                      type="text"
                      className={controlClass('input')}
                      value={training.certificateNumber}
                      onChange={(e) => handleTrainingChange(index, 'certificateNumber', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex justify-end gap-4">
          <button
            type="button"
            onClick={() => router.push('/technician-registry/manage')}
            className="px-6 py-2 rounded-lg border border-[#D6D3D1] text-[#44403C] hover:bg-[#FAFAF9] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2 rounded-lg bg-[#1C1917] text-white hover:bg-[#44403C] transition-colors flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Save className="h-4 w-4" />
            {submitting ? 'Saving...' : 'Save Technician'}
          </button>
        </div>
      </form>
    </div>
  );
}