import { SupportRequest } from '../../types';

// Service to handle student support requests and coordinate with main system
export class RequestService {
  private static instance: RequestService;
  private requestCallbacks: ((request: SupportRequest) => void)[] = [];

  public static getInstance(): RequestService {
    if (!RequestService.instance) {
      RequestService.instance = new RequestService();
    }
    return RequestService.instance;
  }

  // Subscribe to new request notifications
  public onNewRequest(callback: (request: SupportRequest) => void): void {
    this.requestCallbacks.push(callback);
  }

  // Remove subscription
  public removeRequestListener(callback: (request: SupportRequest) => void): void {
    this.requestCallbacks = this.requestCallbacks.filter(cb => cb !== callback);
  }

  // Submit a new support request from student
  public async submitRequest(requestData: {
    category: SupportRequest['category'];
    description: string;
    priority: string;
    studentName: string;
    studentDetails: string;
  }): Promise<SupportRequest> {
    
    // Create the request object
    const newRequest: SupportRequest = {
      id: `r${Date.now()}`,
      requestId: `REQ-26-${Math.floor(Math.random() * 900) + 100}`,
      user: {
        name: requestData.studentName,
        details: requestData.studentDetails,
        image: ''
      },
      category: requestData.category,
      status: 'Open',
      description: requestData.description,
      submittedDate: 'Just Now',
      tag: requestData.priority
    };

    // Notify all listeners (including coordinator dashboard)
    this.notifyRequestSubmitted(newRequest);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500));

    return newRequest;
  }

  private notifyRequestSubmitted(request: SupportRequest): void {
    // Notify coordinator dashboard through global event
    window.dispatchEvent(new CustomEvent('newStudentRequest', {
      detail: request
    }));

    // Also notify any direct callbacks
    this.requestCallbacks.forEach(callback => {
      try {
        callback(request);
      } catch (error) {
        console.error('Error in request callback:', error);
      }
    });
  }

  // Get student's request history
  public async getStudentRequests(studentId: string): Promise<SupportRequest[]> {
    // Mock data for Lerato Khumalo
    return [
      {
        id: 'r351',
        requestId: 'REQ-24-351',
        user: { name: 'Lerato Khumalo', details: 'BSc Computer Science, 1st Year • UCT', image: '' },
        category: 'Academic Support Request',
        status: 'Pending',
        description: 'Urgent: I am completely lost with the Data Structures assignment.',
        submittedDate: 'Jan 14, 2026',
        tag: 'Urgent',
        assignedPartnerName: 'Legal Minds Tutoring',
        secondaryLabel: 'Assigned'
      },
      {
        id: 'r298',
        requestId: 'REQ-24-298',
        user: { name: 'Lerato Khumalo', details: 'BSc Computer Science, 1st Year • UCT', image: '' },
        category: 'Wellness Support Request',
        status: 'Resolved',
        description: 'Need help managing stress with heavy course load.',
        submittedDate: 'Jan 8, 2026',
        tag: 'Normal',
        assignedPartnerName: 'Ubuntu Wellness Hub',
        secondaryLabel: 'Resolved',
        secondaryDate: 'Jan 12, 2026'
      },
      {
        id: 'r245',
        requestId: 'REQ-24-245',
        user: { name: 'Lerato Khumalo', details: 'BSc Computer Science, 1st Year • UCT', image: '' },
        category: 'Technical Support Request',
        status: 'Resolved',
        description: 'Cannot access LMS for Computer Programming course.',
        submittedDate: 'Dec 28, 2025',
        tag: 'High',
        assignedPartnerName: 'IT Support Team',
        secondaryLabel: 'Resolved',
        secondaryDate: 'Dec 29, 2025'
      }
    ];
  }
}

export const requestService = RequestService.getInstance();