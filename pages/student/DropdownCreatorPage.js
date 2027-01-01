/**
 * Page object for Admission Register - School Details Dropdown Creators (12 Gear Icons)
 */
class DropdownCreatorPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;

    // 12 Gear definitions mapping their button selector, modal header, and fields
    this.creators = [
      {
        id: 'religion',
        name: 'Religion',
        buttonSelector: 'button[title="Add Religion"]',
        expectedHeader: 'Religion [New]',
        modalType: 'master-modal',
        fields: {
          name: '#focus_name',
          order: '#sortOrder'
        }
      },
      {
        id: 'caste',
        name: 'Caste',
        buttonSelector: 'button[title="Add Caste"]',
        expectedHeader: 'Caste [New]',
        modalType: 'app-modal',
        fields: {
          name: '#caste_name',
          religion: 'select[id*="religionId"]',
          reservation: 'select[id*="reservationId"]',
          order: 'input[name="sortOrder"]'
        }
      },
      {
        id: 'community',
        name: 'Community',
        buttonSelector: 'button[title="Add Community"]',
        expectedHeader: 'Community [New]',
        modalType: 'master-modal',
        fields: {
          name: '#focus_name',
          order: '#sortOrder'
        }
      },
      {
        id: 'nationality',
        name: 'Nationality',
        buttonSelector: 'button[title="Add Nationality"]',
        expectedHeader: 'Nationality [New]',
        modalType: 'master-modal',
        fields: {
          name: '#focus_name',
          order: '#sortOrder',
          defaultCheck: '#selected'
        }
      },
      {
        id: 'motherTongue',
        name: 'Mother Tongue',
        buttonSelector: 'button[title="Add Mother Tongue"]',
        expectedHeader: 'Mother Tongue [New]',
        modalType: 'master-modal',
        fields: {
          name: '#focus_name',
          order: '#sortOrder',
          defaultCheck: '#selected'
        }
      },
      {
        id: 'country',
        name: 'Country',
        buttonSelector: 'button[title="Add Country"]',
        expectedHeader: 'Country [New]',
        modalType: 'master-modal',
        fields: {
          name: '#focus_name',
          order: '#sortOrder',
          defaultCheck: '#selected'
        }
      },
      {
        id: 'state',
        name: 'State',
        // 7th gear overall, 1st state gear
        buttonSelector: 'button:has(i.fa-gear)[title="Add State"]',
        buttonIndex: 0,
        expectedHeader: 'State [New]',
        modalType: 'app-modal',
        fields: {
          name: '#state_name',
          country: 'select[id*="countryId"]',
          order: 'input[name="sortOrder"]'
        }
      },
      {
        id: 'district',
        name: 'District',
        // 8th gear overall, 2nd state/district gear
        buttonSelector: 'button:has(i.fa-gear)[title="Add State"]',
        buttonIndex: 1,
        expectedHeader: 'District [New]',
        modalType: 'app-modal',
        fields: {
          name: '#district_name',
          state: 'select[id*="stateId"]',
          order: 'input[name="sortOrder"]'
        }
      },
      {
        id: 'guardianRelation',
        name: 'Guardian Relation',
        buttonSelector: 'button[title="Add Guardian Relation"]',
        expectedHeader: 'Guardian Relation [New]',
        modalType: 'master-modal',
        fields: {
          name: '#focus_name',
          order: '#sortOrder'
        }
      },
      {
        id: 'medium',
        name: 'Medium',
        buttonSelector: 'button[title="Add Medium"]',
        expectedHeader: 'Medium [New]',
        modalType: 'master-modal',
        fields: {
          name: '#focus_name',
          order: '#sortOrder',
          defaultCheck: '#selected'
        }
      },
      {
        id: 'course',
        name: 'Course',
        buttonSelector: 'button[title="Add Course"]',
        expectedHeader: 'Course [New]',
        modalType: 'app-modal',
        fields: {
          name: '#district_name',
          confirmCourse: 'select[id*="confirmCourse"]',
          description: '#description',
          section: 'select[id*="sectionId"]',
          order: 'input[name="sortOrder"]'
        }
      },
      {
        id: 'feesCategory',
        name: 'Fees Category',
        buttonSelector: 'button[title="Add Fees Category"]',
        expectedHeader: 'Fees Category [New]',
        modalType: 'master-modal',
        fields: {
          name: '#focus_name'
        }
      },
      // --- Tab 3: Custom Information Dropdown Creators ---
      {
        id: 'information5',
        name: 'Information 5',
        tabName: 'customInformation',
        buttonSelector: 'button[title*="Information5"], button[title*="Information 5"]',
        expectedHeader: 'Information5 [New]',
        modalType: 'master-modal',
        fields: {
          name: '#focus_name',
          order: '#sortOrder'
        }
      },
      {
        id: 'information6',
        name: 'Information 6',
        tabName: 'customInformation',
        buttonSelector: 'button[title*="Information6"], button[title*="Information 6"]',
        expectedHeader: 'Information6 [New]',
        modalType: 'master-modal',
        fields: {
          name: '#focus_name',
          order: '#sortOrder'
        }
      },
      {
        id: 'information7',
        name: 'Information 7',
        tabName: 'customInformation',
        buttonSelector: 'button[title*="Information7"], button[title*="Information 7"]',
        expectedHeader: 'Information7 [New]',
        modalType: 'master-modal',
        fields: {
          name: '#focus_name',
          order: '#sortOrder'
        }
      },
      {
        id: 'information8',
        name: 'Information 8',
        tabName: 'customInformation',
        buttonSelector: 'button[title*="Information8"], button[title*="Information 8"]',
        expectedHeader: 'Information8 [New]',
        modalType: 'master-modal',
        fields: {
          name: '#focus_name',
          order: '#sortOrder'
        }
      }
    ];
  }

  /**
   * Get active modal container locator
   */
  getActiveModal() {
    return this.page.locator('.master-modal-content, .modal-content, .custom-modal-wrapper').locator('visible=true').first();
  }

  /**
   * Open creator modal by index or config
   * @param {number|object} item
   */
  async openCreator(item) {
    const config = typeof item === 'number' ? this.creators[item] : item;

    // If creator specifies a tabName (e.g. customInformation), switch to that tab first
    if (config.tabName) {
      const tabLink = this.page.locator('a, button, li', { hasText: new RegExp(config.tabName === 'customInformation' ? 'Custom Information' : config.tabName, 'i') }).first();
      if (await tabLink.isVisible({ timeout: 2000 }).catch(() => false)) {
        await tabLink.click();
        await this.page.waitForTimeout(500);
      }
    } else {
      // Default to School Details if not on it
      const schoolDetailsTab = this.page.locator('a, button, li', { hasText: /^School Details$/i }).first();
      if (await schoolDetailsTab.isVisible({ timeout: 1000 }).catch(() => false)) {
        const isTabActive = await schoolDetailsTab.evaluate(el => el.classList.contains('active') || el.closest('li')?.classList.contains('active')).catch(() => false);
        if (!isTabActive) {
          await schoolDetailsTab.click().catch(() => {});
          await this.page.waitForTimeout(400);
        }
      }
    }

    let button;
    if (config.buttonIndex !== undefined) {
      button = this.page.locator(config.buttonSelector).nth(config.buttonIndex);
    } else {
      button = this.page.locator(config.buttonSelector).first();
    }

    await button.scrollIntoViewIfNeeded();
    await button.click({ force: true });

    // Wait for the inner dialog/content with this creator's header to be visible
    const expectedTitlePattern = config.expectedHeader.replace(' [New]', '');
    const targetModal = this.page.locator('.master-modal-content, .modal-content, .custom-modal-wrapper')
      .filter({ has: this.page.locator(`.master-modal-title:has-text("${expectedTitlePattern}"), h5:has-text("${expectedTitlePattern}")`) }).first();

    await targetModal.waitFor({ state: 'visible', timeout: 8000 });
    return targetModal;
  }

  /**
   * Close active modal
   */
  async closeModal() {
    // Click close icon inside visible modal
    const closeBtn = this.page.locator('.master-modal-header button:has(i.fa-times), app-modal-component button[aria-label="Close"], app-master-modal-component button:has(i.fa-times), .custom-modal-wrapper button:has(i.fa-times)').locator('visible=true').first();
    
    if (await closeBtn.isVisible()) {
      await closeBtn.click({ force: true });
    } else {
      await this.page.keyboard.press('Escape');
    }

    await this.page.waitForTimeout(600);

    // If modal elements or backdrops linger in the DOM, clean them up cleanly
    await this.page.evaluate(() => {
      document.querySelectorAll('app-modal-component, app-master-modal-component, .custom-modal-wrapper, .custom-modal-backdrop, .modal-backdrop').forEach(el => el.remove());
    }).catch(() => {});

    await this.page.waitForTimeout(300);
  }

  /**
   * Fill dynamic data into the currently opened creator modal
   * @param {object} creatorConfig
   * @param {object} data
   */
  async fillModalData(creatorConfig, data) {
    const expectedTitlePattern = creatorConfig.expectedHeader.replace(' [New]', '');
    const modal = this.page.locator('app-modal-component, app-master-modal-component, .custom-modal-wrapper')
      .filter({ has: this.page.locator(`.master-modal-title:has-text("${expectedTitlePattern}"), h5:has-text("${expectedTitlePattern}")`) }).first();

    if (creatorConfig.fields.name && data.name) {
      const nameInput = modal.locator(creatorConfig.fields.name).first();
      await nameInput.waitFor({ state: 'visible' });
      await nameInput.fill(data.name);
      await this.page.waitForTimeout(300);
    }

    if (creatorConfig.fields.order && data.order !== undefined) {
      // Look inside the form first to avoid targeting the search/filter row in table
      const orderInput = modal.locator('form input[formcontrolname="sortOrder"], form #sortOrder, form input[name="sortOrder"]').first();
      if (await orderInput.isVisible()) {
        await orderInput.focus();
        await this.page.keyboard.press('Control+A');
        await this.page.keyboard.press('Backspace');
        await this.page.keyboard.type(String(data.order));
        await orderInput.dispatchEvent('input');
        await orderInput.dispatchEvent('change');
        await orderInput.evaluate(el => el.blur());
        await this.page.waitForTimeout(300);
      }
    }

    if (creatorConfig.fields.religion && data.religionIndex !== undefined) {
      const relSelect = modal.locator(creatorConfig.fields.religion).first();
      await relSelect.selectOption({ index: data.religionIndex });
    }

    if (creatorConfig.fields.reservation && data.reservationIndex !== undefined) {
      const resSelect = modal.locator(creatorConfig.fields.reservation).first();
      await resSelect.selectOption({ index: data.reservationIndex });
    }

    if (creatorConfig.fields.country) {
      const cSelect = modal.locator(creatorConfig.fields.country).first();
      if (data.countryLabel) {
        await cSelect.selectOption({ label: data.countryLabel });
      } else if (data.countryIndex !== undefined) {
        await cSelect.selectOption({ index: data.countryIndex });
      }
    }

    if (creatorConfig.fields.state) {
      const sSelect = modal.locator(creatorConfig.fields.state).first();
      if (data.stateLabel) {
        await sSelect.selectOption({ label: data.stateLabel });
      } else if (data.stateIndex !== undefined) {
        await sSelect.selectOption({ index: data.stateIndex });
      }
    }

    if (creatorConfig.fields.confirmCourse && data.confirmCourseIndex !== undefined) {
      const ccSelect = modal.locator(creatorConfig.fields.confirmCourse).first();
      await ccSelect.selectOption({ index: data.confirmCourseIndex });
    }

    if (creatorConfig.fields.section && data.sectionIndex !== undefined) {
      const secSelect = modal.locator(creatorConfig.fields.section).first();
      await secSelect.selectOption({ index: data.sectionIndex });
    }

    if (creatorConfig.fields.description && data.description) {
      const descInput = modal.locator(creatorConfig.fields.description).first();
      if (await descInput.isVisible()) {
        await descInput.fill(data.description);
      }
    }
  }

  /**
   * Save modal
   */
  async saveModal(creatorConfig) {
    const modal = this.getActiveModal();
    const saveBtn = modal.locator('button#isUpdating, button:has-text("Save"), button[type="submit"]').first();

    await saveBtn.waitFor({ state: 'visible', timeout: 5000 });
    await saveBtn.click();
    await this.page.waitForTimeout(1500);
  }

  /**
   * Toggle active/inactive status for a given item in modal table
   * @param {string} itemName
   * @returns {Promise<{initialState: string, finalState: string}>}
   */
  async toggleItemStatus(itemName) {
    const modal = this.getActiveModal();
    const row = modal.locator('table tbody tr').filter({ hasText: itemName }).first();
    const toggleBtn = row.locator('button[role="switch"], .gj-switch').first();

    await toggleBtn.waitFor({ state: 'visible', timeout: 5000 });
    const initialState = await toggleBtn.getAttribute('aria-checked');
    await toggleBtn.click();
    await this.page.waitForTimeout(1500);

    const finalState = await toggleBtn.getAttribute('aria-checked');
    return { initialState, finalState };
  }

  /**
   * Click Edit on an item in modal table
   * @param {string} itemName
   */
  async clickEditItem(itemName) {
    const modal = this.getActiveModal();
    const row = modal.locator('table tbody tr').filter({ hasText: itemName }).first();
    const editBtn = row.locator('a.icon-edit, button.icon-edit, i.fa-edit, i.fas.fa-edit, [title*="Edit" i]').first();

    await editBtn.waitFor({ state: 'visible', timeout: 5000 });
    await editBtn.click();
    await this.page.waitForTimeout(1000);
  }

  /**
   * Delete an item in modal table and confirm dialog
   * @param {string} itemName
   * @returns {Promise<boolean>}
   */
  async deleteItem(itemName) {
    const modal = this.getActiveModal();
    const row = modal.locator('table tbody tr').filter({ hasText: itemName }).first();
    const deleteBtn = row.locator('a.icon-delete, button.icon-delete, i.fa-trash, i.fas.fa-trash, [title*="Delete" i]').first();

    await deleteBtn.waitFor({ state: 'visible', timeout: 5000 });

    // Handle browser dialog if triggered
    const dialogPromise = new Promise(resolve => {
      this.page.once('dialog', async d => {
        await d.accept();
        resolve(true);
      });
      setTimeout(() => resolve(false), 2000);
    });

    await deleteBtn.click();
    await dialogPromise;

    // Handle custom SweetAlert confirmation if present
    const swalConfirm = this.page.locator('button.swal2-confirm, button:has-text("Yes"), button:has-text("OK")').locator('visible=true');
    if (await swalConfirm.count() > 0) {
      await swalConfirm.first().click();
    }

    await this.page.waitForTimeout(1500);
    const rowCount = await modal.locator('table tbody tr').filter({ hasText: itemName }).count();
    return rowCount === 0;
  }
}

module.exports = { DropdownCreatorPage };
